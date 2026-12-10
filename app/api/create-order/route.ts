import { NextResponse } from "next/server";
import {
  authenticateRequest,
  extractRazorpayError,
  getRazorpayConfig,
} from "@/lib/razorpay-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const razorpayConfig = getRazorpayConfig();
  if (!razorpayConfig) {
    return NextResponse.json(
      { error: "Razorpay secrets are not configured." },
      { status: 500 },
    );
  }

  const auth = await authenticateRequest(req);
  if ("response" in auth) return auth.response;
  const { user, supabase } = auth;

  const body = await req.json().catch(() => null);
  const campaignId =
    typeof body?.campaign_id === "string" ? body.campaign_id.trim() : "";
  const rawAmount = Number(body?.amount);

  if (!campaignId) {
    return NextResponse.json(
      { error: "campaign_id is required." },
      { status: 400 },
    );
  }
  if (!Number.isFinite(rawAmount) || rawAmount < 1) {
    return NextResponse.json(
      { error: "Minimum contribution amount is ₹1." },
      { status: 400 },
    );
  }

  const amountPaise = Math.round(rawAmount * 100);
  if (!Number.isSafeInteger(amountPaise) || amountPaise < 100) {
    return NextResponse.json(
      { error: "Amount must be at least 100 paise (₹1)." },
      { status: 400 },
    );
  }

  const { data: campaign, error: campaignError } = await supabase
    .from("campaigns")
    .select("id, title, status")
    .eq("id", campaignId)
    .single();

  if (campaignError || !campaign) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }
  if (campaign.status !== "active") {
    return NextResponse.json(
      { error: "This campaign is no longer active." },
      { status: 400 },
    );
  }

  try {
    const order = await razorpayConfig.client.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: `cmp_${campaignId.slice(0, 8)}_${Date.now()}`,
      notes: {
        campaign_id: campaignId,
        user_id: user.id,
      },
    });

    if (
      !order.id ||
      Number(order.amount) !== amountPaise ||
      order.currency !== "INR"
    ) {
      return NextResponse.json(
        { error: "Razorpay returned an invalid order." },
        { status: 502 },
      );
    }

    return NextResponse.json({
      key_id: razorpayConfig.keyId,
      order_id: order.id,
      amount: Number(order.amount),
      currency: order.currency,
    });
  } catch (err) {
    const { status, message } = extractRazorpayError(
      err,
      "Failed to create Razorpay order.",
    );
    return NextResponse.json({ error: message }, { status });
  }
}
