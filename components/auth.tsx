"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/supabase";
import { Button, Card, Input, Sticker } from "./ui";

export function Auth({ signup = false }: { signup?: boolean }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [oauthProvider, setOauthProvider] = useState<
    "google" | "github" | null
  >(null);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!isSupabaseConfigured()) {
      setError(
        "Supabase environment variables are not configured in .env.local.",
      );
      return;
    }
    setPending(true);
    try {
      if (signup) {
        const res = await api.signUpWithPassword(name, email, password);
        if (res.session) {
          router.push("/dashboard");
          router.refresh();
        } else {
          setNotice(
            "Check your inbox to confirm your email address, then log in.",
          );
          setPending(false);
        }
      } else {
        await api.signInWithPassword(email, password);
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setPending(false);
      setError((err as Error).message);
    }
  }

  async function handleOAuth(provider: "google" | "github") {
    setError("");
    setNotice("");
    if (!isSupabaseConfigured()) {
      setError(
        "Supabase environment variables are not configured in .env.local.",
      );
      return;
    }
    setOauthProvider(provider);
    try {
      await api.signInWithOAuth(provider);
    } catch (err) {
      setOauthProvider(null);
      setError((err as Error).message);
    }
  }

  return (
    <div className="shell section">
      <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-2">
        <div>
          <Sticker
            className="mb-8 text-pink"
            text="YOU BELONG HERE. BRING YOUR BIG IDEAS."
          />
          <p className="eyebrow mb-4">A little belief. A lot of possibility.</p>
          <h1 className="display text-5xl md:text-6xl">
            {signup ? "FIND YOUR PEOPLE." : "WELCOME BACK, BELIEVER."}
          </h1>
          <p className="mt-6 max-w-sm text-lg leading-relaxed">
            The next good thing starts with people like you. Let’s make
            something happen.
          </p>
        </div>
        <Card className="p-7 md:p-9">
          <h2 className="display text-3xl">
            {signup ? "COME ON IN." : "YOUR NEXT CHAPTER."}
          </h2>
          <p className="mb-6 mt-3 text-sm">
            {signup
              ? "Create your account to launch campaigns and back ideas."
              : "Your campaigns and contributions are right where you left them."}
          </p>
          <div className="mb-6 grid gap-3">
            <button
              type="button"
              disabled={pending || oauthProvider !== null}
              onClick={() => handleOAuth("google")}
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-pill border-[3px] border-ink bg-paper px-5 py-3 text-sm font-extrabold uppercase tracking-wide shadow-press"
            >
              <span aria-hidden="true">G</span>
              <span>
                {oauthProvider === "google"
                  ? "Connecting to Google…"
                  : "Continue with Google"}
              </span>
            </button>
            <button
              type="button"
              disabled={pending || oauthProvider !== null}
              onClick={() => handleOAuth("github")}
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-pill border-[3px] border-ink bg-paper px-5 py-3 text-sm font-extrabold uppercase tracking-wide shadow-press"
            >
              <span aria-hidden="true">⌘</span>
              <span>
                {oauthProvider === "github"
                  ? "Connecting to GitHub…"
                  : "Continue with GitHub"}
              </span>
            </button>
          </div>
          <div className="mb-6 flex items-center gap-3 text-xs font-extrabold uppercase tracking-wider text-muted">
            <span className="h-[2px] flex-1 bg-ink" />
            <span>or with email</span>
            <span className="h-[2px] flex-1 bg-ink" />
          </div>
          <form onSubmit={submit} className="grid gap-5">
            {signup && (
              <Input
                label="Your name"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                placeholder="What should we call you?"
                required
                maxLength={80}
              />
            )}
            <Input
              label="Email address"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="you@somethinggood.com"
              required
              maxLength={254}
            />
            <Input
              label="Password"
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={signup ? "new-password" : "current-password"}
              placeholder="At least 6 characters"
              required
              minLength={6}
            />
            {notice && (
              <p
                role="status"
                className="rounded-frame border-2 border-ink bg-teal p-3 text-sm font-bold text-accent-ink"
              >
                {notice}
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm font-bold text-danger">
                {error}
              </p>
            )}
            <Button type="submit" disabled={pending || oauthProvider !== null}>
              {pending
                ? "Just a moment…"
                : signup
                  ? "Join the good things"
                  : "Log in"}
            </Button>
          </form>
          <p className="divider mt-7 pt-5 text-sm">
            {signup ? "Already part of the crew?" : "New around here?"}{" "}
            <Link
              className="font-extrabold underline"
              href={signup ? "/login" : "/signup"}
            >
              {signup ? "Log in" : "Join us"}
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
