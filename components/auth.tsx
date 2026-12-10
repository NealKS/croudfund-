"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Button, Card, Input, Sticker } from "./ui";
export function Auth({ signup = false }: { signup?: boolean }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    try {
      const fields = new FormData(e.currentTarget as HTMLFormElement);
      const submittedEmail = String(fields.get("email") || "").trim();
      api.signIn(
        signup
          ? String(fields.get("name") || "")
          : submittedEmail.split("@")[0],
        submittedEmail,
      );
      router.push("/dashboard");
    } catch (e) {
      setPending(false);
      setError((e as Error).message);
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
              ? "Make room for your next big little idea."
              : "Your ideas are right where you left them."}
          </p>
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
            <div className="rounded-frame border-2 border-ink bg-paper p-4 text-xs leading-relaxed">
              <strong>Demo {signup ? "signup" : "login"}.</strong> Use any valid
              email to explore. This creates a browser-only profile; no
              password, email verification, or secure account is involved.
            </div>
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <Button type="submit" disabled={pending}>
              {pending
                ? "Coming right up…"
                : signup
                  ? "Join the good things"
                  : "Log in to demo"}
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
