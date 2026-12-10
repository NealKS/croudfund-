import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function computeHmacSha256Hex(
  secret: string,
  payload: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payload),
  );
  return Array.from(new Uint8Array(signatureBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const razorpayKeyId = Deno.env.get("RAZORPAY_KEY_ID");
    const razorpayKeySecret = Deno.env.get("RAZORPAY_KEY_SECRET");

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return json({ error: "Supabase environment is not configured." }, 500);
    }
    if (!razorpayKeyId || !razorpayKeySecret) {
      return json({ error: "Razorpay secret is not configured." }, 500);
    }

    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return json({ error: "Authorization header required." }, 401);
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser(token);

    if (authError || !user) {
      return json({ error: "Unauthorized." }, 401);
    }

    const body = await req.json().catch(() => null);
    const campaignId =
      typeof body?.campaign_id === "string" ? body.campaign_id.trim() : "";
    const orderId =
      typeof body?.razorpay_order_id === "string"
        ? body.razorpay_order_id.trim()
        : "";
    const paymentId =
      typeof body?.razorpay_payment_id === "string"
        ? body.razorpay_payment_id.trim()
        : "";
    const signature =
      typeof body?.razorpay_signature === "string"
        ? body.razorpay_signature.trim()
        : "";

    if (!campaignId || !orderId || !paymentId || !signature) {
      return json({ error: "Missing required payment verification fields." }, 400);
    }
    if (!/^order_[a-zA-Z0-9]+$/.test(orderId) || !/^pay_[a-zA-Z0-9]+$/.test(paymentId) || !/^[a-fA-F0-9]{64}$/.test(signature)) {
      return json({ error: "Invalid payment verification fields." }, 400);
    }

    const expectedSignature = await computeHmacSha256Hex(
      razorpayKeySecret,
      `${orderId}|${paymentId}`,
    );

    if (!timingSafeEqualHex(expectedSignature, signature.toLowerCase())) {
      return json({ error: "Invalid Razorpay payment signature." }, 400);
    }

    // Never trust the browser's campaign, amount or payment status.
    const headers = { Authorization: `Basic ${btoa(`${razorpayKeyId}:${razorpayKeySecret}`)}` };
    const [orderResponse, paymentResponse] = await Promise.all([
      fetch(`https://api.razorpay.com/v1/orders/${orderId}`, { headers }),
      fetch(`https://api.razorpay.com/v1/payments/${paymentId}`, { headers }),
    ]);
    if (!orderResponse.ok || !paymentResponse.ok) {
      return json({ error: "Unable to confirm payment with Razorpay. Retry verification." }, 502);
    }
    const order = await orderResponse.json();
    let payment = await paymentResponse.json();
    if (order.id !== orderId || payment.id !== paymentId || payment.order_id !== orderId ||
        order.notes?.campaign_id !== campaignId || order.notes?.user_id !== user.id ||
        order.currency !== "INR" || payment.currency !== order.currency ||
        !Number.isSafeInteger(order.amount) || order.amount < 100 || payment.amount !== order.amount) {
      return json({ error: "Payment does not match this campaign, backer or order." }, 400);
    }
    if (payment.status === "authorized") {
      const capture = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}/capture`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ amount: order.amount, currency: order.currency }),
      });
      // Auto-capture may have completed concurrently; re-read authoritative state.
      const capturedResponse = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}`, { headers });
      if (!capturedResponse.ok) return json({ error: "Unable to confirm capture. Retry verification." }, 502);
      payment = await capturedResponse.json();
      if (!capture.ok && payment.status !== "captured") {
        return json({ error: "Payment capture is pending. Retry verification." }, 409);
      }
    }
    if (payment.status !== "captured" || payment.amount !== order.amount || payment.order_id !== orderId || payment.currency !== "INR") {
      return json({ error: "Payment has not been captured." }, 409);
    }
    const amount = order.amount / 100;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const verifiedUserId = user.id;
    const columns = "id, user_id, campaign_id, amount, razorpay_order_id, razorpay_payment_id, status, created_at";
    async function findContribution() {
      return await adminClient.from("contributions").select(columns)
        .eq("razorpay_payment_id", paymentId).maybeSingle();
    }
    function matchesContribution(row: Record<string, unknown>) {
      return row.user_id === verifiedUserId && row.campaign_id === campaignId &&
        row.razorpay_order_id === orderId && Number(row.amount) === amount && row.status === "success";
    }
    const { data: existingContribution, error: lookupError } = await findContribution();
    if (lookupError) return json({ error: lookupError.message }, 500);
    if (existingContribution) {
      return matchesContribution(existingContribution)
        ? json({ verified: true, contribution: existingContribution })
        : json({ error: "Payment is already recorded for another contribution." }, 409);
    }

    // Ensure profile exists even if user signed up before trigger was created
    const { data: existingProfile, error: profileLookupError } = await adminClient
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (profileLookupError) return json({ error: profileLookupError.message }, 500);
    if (!existingProfile) {
      const fallbackName =
        (user.user_metadata?.full_name as string) ||
        (user.user_metadata?.name as string) ||
        user.email?.split("@")[0] ||
        "Supporter";
      const { error: profileError } = await adminClient.from("profiles").upsert({
        id: user.id,
        name: fallbackName,
        email: user.email || `${user.id}@users.noreply`,
        avatar_url:
          (user.user_metadata?.avatar_url as string) ||
          (user.user_metadata?.picture as string) ||
          null,
      }, { onConflict: "id", ignoreDuplicates: true });
      if (profileError) return json({ error: profileError.message }, 500);
    }

    const { data: contribution, error: insertError } = await adminClient
      .from("contributions")
      .insert({
        user_id: user.id,
        campaign_id: campaignId,
        amount,
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        status: "success",
      })
      .select(columns)
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        const { data: recorded } = await findContribution();
        if (recorded && matchesContribution(recorded)) {
          return json({ verified: true, contribution: recorded });
        }
      }
      return json({ error: insertError.message }, 500);
    }
    // campaign_stats derives amount_raised/backers_count from successful rows;
    // inserting once avoids double-counting on checkout callback retries.

    return json({ verified: true, contribution });
  } catch (error) {
    return json(
      { error: error instanceof Error ? error.message : "Verification failed." },
      500,
    );
  }
});
