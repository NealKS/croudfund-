"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { Button, Card } from "@/components/ui";

const exchangedCodes = new Map<string, Promise<void>>();

async function exchangeCodeOnce(code: string): Promise<void> {
  const existing = exchangedCodes.get(code);
  if (existing) return existing;

  const task = (async () => {
    const supabase = getSupabaseClient();
    // Wait for Supabase initialize() (including detectSessionInUrl) to finish first.
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) return;

    const { error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) {
      const {
        data: { session: recoveredSession },
      } = await supabase.auth.getSession();
      if (!recoveredSession) {
        throw new Error(exchangeError.message);
      }
    }
  })();

  exchangedCodes.set(code, task);
  try {
    await task;
  } catch (err) {
    exchangedCodes.delete(code);
    throw err;
  }
}

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function completeAuth() {
      if (!isSupabaseConfigured()) {
        setError("Supabase is not configured.");
        return;
      }
      try {
        const params = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(
          window.location.hash.replace(/^#/, ""),
        );
        const oauthError =
          params.get("error_description") ||
          params.get("error") ||
          hashParams.get("error_description") ||
          hashParams.get("error");
        if (oauthError) {
          throw new Error(oauthError);
        }
        const code = params.get("code");
        if (code) {
          await exchangeCodeOnce(code);
        }
        const { user } = await api.getSessionAndProfile();
        if (!user) {
          throw new Error("No active sign-in session found. Please try again.");
        }
        if (!cancelled) {
          router.replace("/dashboard");
          router.refresh();
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not complete authentication.",
          );
        }
      }
    }
    completeAuth();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div className="shell section">
      <Card className="mx-auto max-w-lg p-8 text-center">
        {error ? (
          <>
            <h1 className="display text-3xl">SIGN-IN COULDN’T FINISH.</h1>
            <p className="my-4 text-sm text-danger">{error}</p>
            <Button href="/login">Back to login</Button>
          </>
        ) : (
          <>
            <h1 className="display text-3xl">SIGNING YOU IN.</h1>
            <p className="mt-4 text-sm text-muted">
              Finishing your authentication and loading your profile…
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
