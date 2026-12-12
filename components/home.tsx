"use client";
import { LogoMark } from "./brand";
import { BrandLoading } from "./brand";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { api } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/supabase";
import { money, type Campaign } from "@/lib/types";
import { Button, Card, Marquee, Pill, Reveal, Stat } from "./ui";
import { CreativeCanvas } from "./creative-canvas";
import { ProjectCard } from "./project-card";
import { headline, word } from "@/lib/motion";

export function Home() {
  const reduced = useReducedMotion();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!isSupabaseConfigured()) {
        setError(
          "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
        );
        setLoading(false);
        return;
      }
      try {
        const list = await api.getCampaigns();
        if (!cancelled) {
          setCampaigns(list);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError((err as Error).message);
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const totalRaised = campaigns.reduce((sum, c) => sum + c.amount_raised, 0);
  const totalBackers = campaigns.reduce((sum, c) => sum + c.backers_count, 0);

  return (
    <>
      <section className="shell hero-panel grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
        <div className="relative z-10">
          <div className="mb-7 flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-pill bg-orange" />
            <p className="eyebrow">A home for your next big little thing</p>
          </div>
          <motion.h1
            variants={headline}
            initial={reduced ? false : "hidden"}
            animate="visible"
            className="display hero-title"
          >
            {["Little ideas.", "Big possibility."].map((line, i) => (
              <span
                key={line}
                className={`block pb-1 ${i === 1 ? "marker-word" : ""}`}
              >
                {line.split(" ").map((text, index) => (
                  <motion.span
                    key={text}
                    variants={word}
                    className="inline-block"
                  >
                    {index > 0 ? "\u00a0" : ""}
                    {text}
                  </motion.span>
                ))}
              </span>
            ))}
          </motion.h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed">
            Every great thing starts with a little “what if?”
            <br className="hidden sm:block" /> Back something you believe in. Or
            give your own idea a place to grow.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Button href="/explore">Explore projects</Button>
            <Link
              href="/create"
              className="inline-flex items-center border-b-2 border-ink py-2 text-sm font-extrabold"
            >
              Start a project +
            </Link>
          </div>
          <div className="mt-9 flex items-center gap-3">
            <div className="flex -space-x-2" aria-hidden="true">
              {["bg-teal", "bg-pink", "bg-periwinkle", "bg-yellow"].map(
                (color, i) => (
                  <span
                    key={color}
                    className={`flex h-9 w-9 items-center justify-center rounded-pill border-2 border-ink ${color} text-lg text-accent-ink`}
                  >
                    {["☺", "✿", "★", "☺"][i]}
                  </span>
                ),
              )}
            </div>
            <p className="text-xs">
              <strong>
                {campaigns.length}{" "}
                {campaigns.length === 1 ? "live campaign" : "live campaigns"}.
              </strong>
              <br />
              {money(totalRaised)} raised together.
            </p>
          </div>
        </div>
        <CreativeCanvas />
      </section>
      <Marquee />
      <aside className="shell mt-12" aria-label="Follow Boldside on Instagram">
        <Reveal>
          <Card className="relative overflow-hidden bg-periwinkle p-6 text-accent-ink md:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <span className="flex h-20 w-20 shrink-0 -rotate-6 items-center justify-center rounded-card border-2 border-accent-ink bg-cream shadow-hard"><LogoMark className="h-16 w-16" /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide">The ideas don’t stop here</p>
                  <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight">Meet us behind the scenes.</h2>
                  <p className="mt-2 text-sm">Maker stories, fresh ideas, and the little wins along the way.</p>
                </div>
              </div>
              <a href="https://www.instagram.com/boldside.in/" target="_blank" rel="noopener noreferrer" className="builder-link flex shrink-0 items-center justify-between gap-6 rounded-button border-2 border-accent-ink bg-yellow px-6 py-4 shadow-hard" aria-label="Follow @boldside.in on Instagram">
                <span><span className="block text-xs font-medium">Follow us on Instagram</span><strong className="text-2xl">@boldside.in</strong></span>
                <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
              </a>
            </div>
          </Card>
        </Reveal>
      </aside>
      <section className="shell section">
        <Reveal>
          <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow mb-3">
                A little different. A lot of heart.
              </p>
              <h2 className="display text-4xl md:text-5xl">
                Good things in the making.
              </h2>
            </div>
            <Link
              href="/explore"
              className="border-b-2 border-ink pb-1 text-sm font-extrabold"
            >
              See all projects ↗
            </Link>
          </div>
          {loading ? (
            <BrandLoading />
          ) : error ? (
            <Card className="p-8">
              <p role="alert" className="font-bold text-danger">
                {error}
              </p>
            </Card>
          ) : campaigns.length > 0 ? (
            <div className="grid gap-7 md:grid-cols-3">
              {campaigns.slice(0, 3).map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center">
              <h3 className="display text-3xl">Your idea could be the first.</h3>
              <p className="my-4 text-sm text-muted">
                Be the first creator to launch a live campaign on Boldside.
              </p>
              <Button href="/create">Start the first campaign</Button>
            </Card>
          )}
        </Reveal>
      </section>
      <section className="border-y-2 border-ink bg-cream">
        <div className="shell section">
          <Reveal>
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 className="display text-4xl md:text-6xl">
                One small step.
                <br />
                A whole lot of possibility.
              </h2>
              <p className="max-w-xs text-base">
                No gatekeepers. No big corporations.
                <br />
                Just people showing up for people.
              </p>
            </div>
            <div className="grid gap-7 md:grid-cols-3">
              {[
                {
                  number: "01",
                  title: "Find your spark.",
                  body: "Discover independent projects that make you stop, smile, and think “that should exist.”",
                  tone: "bg-cream",
                  icon: "↗",
                },
                {
                  number: "02",
                  title: "Give it a push.",
                  body: "Back a creator in ₹, pick a reward, and help turn a what-if into something real.",
                  tone: "bg-cream",
                  icon: "☺",
                },
                {
                  number: "03",
                  title: "Be part of it.",
                  body: "Follow the journey. Meet the maker. Say “I helped make that happen.”",
                  tone: "bg-cream",
                  icon: "+",
                },
              ].map((s) => (
                <Card key={s.number} hover className={`${s.tone} p-6`}>
                  <div className="mb-8 flex items-start justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-frame border-2 border-ink bg-yellow font-display text-xl text-accent-ink">{s.number}</span>
                    <span aria-hidden="true" className="text-5xl">
                      {s.icon}
                    </span>
                  </div>
                  <h3 className="display text-2xl">{s.title}</h3>
                  <p className="mt-4 text-sm leading-relaxed">{s.body}</p>
                </Card>
              ))}
            </div>
          </Reveal>
        </div>
      </section>
      <section className="shell my-12 grid gap-10 rounded-card border-2 border-ink bg-cream px-6 py-10 text-center shadow-hard sm:grid-cols-3">
        <div>
          <p className="display text-4xl md:text-5xl">{money(totalRaised)}</p>
          <p className="mt-3 text-sm font-semibold">
            Raised for independent ideas
          </p>
        </div>
        <Stat value={totalBackers} label="Successful contributions recorded" />
        <Stat value={campaigns.length} label="Active & launched campaigns" />
      </section>
      <section className="shell pb-20">
        <Reveal>
          <Card className="relative overflow-hidden bg-teal px-6 py-12 text-center text-accent-ink md:p-14">
            <span
              aria-hidden="true"
              className="absolute left-5 top-4 text-5xl md:left-10 md:top-10"
            >
              <LogoMark className="mx-auto h-12 w-12" />
            </span>
            <Pill tone="cream">Your next chapter starts here</Pill>
            <h2 className="display mx-auto mb-5 mt-7 max-w-3xl text-4xl md:text-6xl">
              That idea in your head?
              <br />
              Let’s make it happen.
            </h2>
            <p className="mb-7">
              You bring the spark. We’ll help you find your people.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button href="/create">Start a project</Button>
              <Button href="/explore" variant="cream">
                Explore projects
              </Button>
            </div>
            <span
              aria-hidden="true"
              className="absolute bottom-5 right-5 text-5xl md:right-10"
            >
              <LogoMark className="inline-block h-5 w-5 align-middle" />
            </span>
          </Card>
        </Reveal>
      </section>
    </>
  );
}
