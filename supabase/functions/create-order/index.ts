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
    const razorpayKeyId = Deno.env.get("RAZORPAY_KEY_ID");
    const razorpayKeySecret = Deno.env.get("RAZORPAY_KEY_SECRET");

    if (!supabaseUrl || !supabaseAnonKey) {
      return json({ error: "Supabase environment is not configured." }, 500);
    }
    if (!razorpayKeyId || !razorpayKeySecret) {
      return json({ error: "Razorpay secrets are not configured." }, 500);
    }

    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return json({ error: "Authorization header required." }, 401);
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return json({ error: "Please log in to back this campaign." }, 401);
    }

    const body = await req.json().catch(() => null);
    const campaignId =
      typeof body?.campaign_id === "string" ? body.campaign_id.trim() : "";
    const rawAmount = Number(body?.amount);

    if (!campaignId) {
      return json({ error: "campaign_id is required." }, 400);
    }
    if (!Number.isFinite(rawAmount) || rawAmount < 1) {
      return json({ error: "Minimum contribution amount is ₹1." }, 400);
    }

    const amountPaise = Math.round(rawAmount * 100);
    if (!Number.isSafeInteger(amountPaise) || amountPaise < 100) {
      return json({ error: "Amount must be at least 100 paise (₹1)." }, 400);
    }

    const { data: campaign, error: campaignError } = await supabase
      .from("campaigns")
      .select("id, title, status")
      .eq("id", campaignId)
      .single();

    if (campaignError || !campaign) {
      return json({ error: "Campaign not found." }, 404);
    }
    if (campaign.status !== "active") {
      return json({ error: "This campaign is no longer active." }, 400);
    }

    const credentials = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
    const razorpayResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: `cmp_${campaignId.slice(0, 8)}_${Date.now()}`,
        notes: {
          campaign_id: campaignId,
          user_id: user.id,
        },
      }),
    });

    const razorpayData = await razorpayResponse.json().catch(() => ({}));
    if (!razorpayResponse.ok) {
      const status = razorpayResponse.status === 401 ? 401 : 500;
      return json(
        {
          error:
            razorpayData?.error?.description ||
            "Failed to create Razorpay order.",
        },
        status,
      );
    }

    if (!razorpayData.id || razorpayData.amount !== amountPaise || razorpayData.currency !== "INR") {
      return json({ error: "Razorpay returned an invalid order." }, 502);
    }
    return json({
      key_id: razorpayKeyId,
      order_id: razorpayData.id,
      amount: razorpayData.amount,
      currency: razorpayData.currency,
    });
  } catch (error) {
    return json(
      { error: error instanceof Error ? error.message : "Unexpected error." },
      500,
    );
  }
});
