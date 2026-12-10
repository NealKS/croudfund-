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
    const razorpayKeySecret = Deno.env.get("RAZORPAY_KEY_SECRET");

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return json({ error: "Supabase environment is not configured." }, 500);
    }
    if (!razorpayKeySecret) {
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
    const amount = Number(body?.amount);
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
    if (!Number.isFinite(amount) || amount < 1) {
      return json({ error: "Invalid contribution amount." }, 400);
    }

    const expectedSignature = await computeHmacSha256Hex(
      razorpayKeySecret,
      `${orderId}|${paymentId}`,
    );

    if (!timingSafeEqualHex(expectedSignature, signature.toLowerCase())) {
      return json({ error: "Invalid Razorpay payment signature." }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Ensure profile exists even if user signed up before trigger was created
    const { data: existingProfile } = await adminClient
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (!existingProfile) {
      const fallbackName =
        (user.user_metadata?.full_name as string) ||
        (user.user_metadata?.name as string) ||
        user.email?.split("@")[0] ||
        "Supporter";
      await adminClient.from("profiles").insert({
        id: user.id,
        name: fallbackName,
        email: user.email || `${user.id}@users.noreply`,
        avatar_url:
          (user.user_metadata?.avatar_url as string) ||
          (user.user_metadata?.picture as string) ||
          null,
      });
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
      .select("id, campaign_id, amount, razorpay_order_id, razorpay_payment_id, status, created_at")
      .single();

    if (insertError) {
      return json({ error: insertError.message }, 500);
    }

    return json({ verified: true, contribution });
  } catch (error) {
    return json(
      { error: error instanceof Error ? error.message : "Verification failed." },
      500,
    );
  }
});
