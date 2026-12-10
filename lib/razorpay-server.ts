import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import Razorpay from "razorpay";

type AuthSuccess = {
  user: User;
  supabase: SupabaseClient;
};

type AuthFailure = {
  response: NextResponse;
};

/**
 * Return configured Razorpay SDK client and key ID from server env vars.
 */
export function getRazorpayConfig(): {
  keyId: string;
  keySecret: string;
  client: Razorpay;
} | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  if (!keyId || !keySecret) return null;
  return {
    keyId,
    keySecret,
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
  };
}

/**
 * Return a privileged Supabase client using the server secret/service-role key.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  const supabaseUrl =
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    "";
  const secretKey =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "";
  if (!supabaseUrl || !secretKey) return null;
  return createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Authenticate a request using its Supabase Bearer JWT.
 */
export async function authenticateRequest(
  req: Request,
): Promise<AuthSuccess | AuthFailure> {
  const supabaseUrl =
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    "";
  const supabaseAnonKey =
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    "";

  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      response: NextResponse.json(
        { error: "Supabase environment is not configured." },
        { status: 500 },
      ),
    };
  }

  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return {
      response: NextResponse.json(
        { error: "Please log in to back this campaign." },
        { status: 401 },
      ),
    };
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    return {
      response: NextResponse.json(
        { error: "Please log in to back this campaign." },
        { status: 401 },
      ),
    };
  }

  return { user, supabase };
}

/**
 * Normalize errors thrown by the Razorpay Node SDK into HTTP status and message.
 */
export function extractRazorpayError(
  err: unknown,
  fallbackMessage: string,
): { status: number; message: string } {
  if (err && typeof err === "object") {
    const record = err as {
      statusCode?: number;
      error?: { description?: string };
      message?: string;
    };
    const status = record.statusCode === 401 ? 401 : 500;
    const message =
      record.error?.description || record.message || fallbackMessage;
    return { status, message };
  }
  return { status: 500, message: fallbackMessage };
}
