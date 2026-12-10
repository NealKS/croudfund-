"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { Button, Card } from "@/components/ui";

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
        const supabase = getSupabaseClient();
        const params = new URLSearchParams(window.location.search);
        const oauthError =
          params.get("error_description") || params.get("error");
        if (oauthError) {
          throw new Error(oauthError);
        }
        const code = params.get("code");
        if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw new Error(exchangeError.message);
        }
        await api.getSessionAndProfile();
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
