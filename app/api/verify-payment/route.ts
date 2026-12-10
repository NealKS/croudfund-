import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  authenticateRequest,
  extractRazorpayError,
  getRazorpayConfig,
  getSupabaseAdmin,
} from "@/lib/razorpay-server";

export const runtime = "nodejs";

function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string,
  keySecret: string,
): boolean {
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signature.toLowerCase(), "utf8");
  return (
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf)
  );
}

export async function POST(req: Request) {
  const razorpayConfig = getRazorpayConfig();
  if (!razorpayConfig) {
    return NextResponse.json(
      { error: "Razorpay secrets are not configured." },
      { status: 500 },
    );
  }

  const adminClient = getSupabaseAdmin();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Supabase server key is not configured." },
      { status: 500 },
    );
  }

  const auth = await authenticateRequest(req);
  if ("response" in auth) return auth.response;
  const { user } = auth;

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
    return NextResponse.json(
      { error: "Missing required payment verification fields." },
      { status: 400 },
    );
  }
  if (
    !/^order_[a-zA-Z0-9]+$/.test(orderId) ||
    !/^pay_[a-zA-Z0-9]+$/.test(paymentId) ||
    !/^[a-fA-F0-9]{64}$/.test(signature)
  ) {
    return NextResponse.json(
      { error: "Invalid payment verification fields." },
      { status: 400 },
    );
  }

  if (
    !verifyRazorpaySignature(
      orderId,
      paymentId,
      signature,
      razorpayConfig.keySecret,
    )
  ) {
    return NextResponse.json(
      { error: "Invalid Razorpay payment signature." },
      { status: 400 },
    );
  }

  let order;
  let payment;
  try {
    [order, payment] = await Promise.all([
      razorpayConfig.client.orders.fetch(orderId),
      razorpayConfig.client.payments.fetch(paymentId),
    ]);
  } catch (err) {
    const { status, message } = extractRazorpayError(
      err,
      "Unable to confirm payment with Razorpay. Retry verification.",
    );
    return NextResponse.json({ error: message }, { status });
  }

  const orderAmount = Number(order.amount);
  const paymentAmount = Number(payment.amount);
  if (
    order.id !== orderId ||
    payment.id !== paymentId ||
    payment.order_id !== orderId ||
    order.notes?.campaign_id !== campaignId ||
    order.notes?.user_id !== user.id ||
    order.currency !== "INR" ||
    payment.currency !== order.currency ||
    !Number.isSafeInteger(orderAmount) ||
    orderAmount < 100 ||
    paymentAmount !== orderAmount
  ) {
    return NextResponse.json(
      { error: "Payment does not match this campaign, backer or order." },
      { status: 400 },
    );
  }

  if (payment.status === "authorized") {
    try {
      await razorpayConfig.client.payments.capture(
        paymentId,
        orderAmount,
        order.currency,
      );
    } catch {
      // Auto-capture may have completed concurrently; re-read authoritative state below.
    }
    try {
      payment = await razorpayConfig.client.payments.fetch(paymentId);
    } catch (err) {
      const { status, message } = extractRazorpayError(
        err,
        "Unable to confirm capture. Retry verification.",
      );
      return NextResponse.json({ error: message }, { status });
    }
    if (payment.status !== "captured") {
      return NextResponse.json(
        { error: "Payment capture is pending. Retry verification." },
        { status: 409 },
      );
    }
  }

  if (
    payment.status !== "captured" ||
    Number(payment.amount) !== orderAmount ||
    payment.order_id !== orderId ||
    payment.currency !== "INR"
  ) {
    return NextResponse.json(
      { error: "Payment has not been captured." },
      { status: 409 },
    );
  }

  const amount = orderAmount / 100;
  const columns =
    "id, user_id, campaign_id, amount, razorpay_order_id, razorpay_payment_id, status, created_at";

  async function findContribution() {
    return await adminClient!
      .from("contributions")
      .select(columns)
      .eq("razorpay_payment_id", paymentId)
      .maybeSingle();
  }

  function matchesContribution(row: Record<string, unknown>) {
    return (
      row.user_id === user.id &&
      row.campaign_id === campaignId &&
      row.razorpay_order_id === orderId &&
      Number(row.amount) === amount &&
      row.status === "success"
    );
  }

  const { data: existingContribution, error: lookupError } =
    await findContribution();
  if (lookupError) {
    return NextResponse.json({ error: lookupError.message }, { status: 500 });
  }
  if (existingContribution) {
    return matchesContribution(existingContribution)
      ? NextResponse.json({ verified: true, contribution: existingContribution })
      : NextResponse.json(
          { error: "Payment is already recorded for another contribution." },
          { status: 409 },
        );
  }

  const { data: existingProfile, error: profileLookupError } = await adminClient
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileLookupError) {
    return NextResponse.json(
      { error: profileLookupError.message },
      { status: 500 },
    );
  }
  if (!existingProfile) {
    const fallbackName =
      (user.user_metadata?.full_name as string) ||
      (user.user_metadata?.name as string) ||
      user.email?.split("@")[0] ||
      "Supporter";
    const { error: profileError } = await adminClient.from("profiles").upsert(
      {
        id: user.id,
        name: fallbackName,
        email: user.email || `${user.id}@users.noreply`,
        avatar_url:
          (user.user_metadata?.avatar_url as string) ||
          (user.user_metadata?.picture as string) ||
          null,
      },
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 500 });
    }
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
        return NextResponse.json({ verified: true, contribution: recorded });
      }
    }
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ verified: true, contribution });
}
