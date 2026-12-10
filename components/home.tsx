"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { api } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/supabase";
import { money, type Campaign } from "@/lib/types";
import { Button, Card, Marquee, Pill, Reveal, Stat, Sticker } from "./ui";
import { ProjectCard } from "./project-card";
import { headline, word } from "@/lib/motion";

function Turntable() {
  return (
    <svg
      viewBox="0 0 500 420"
      role="img"
      aria-label="Illustration of a portable recycled-plastic record player in mustard yellow"
      className="w-full"
    >
      <path
        d="M45 334Q242 292 460 344L417 375 73 377Z"
        fill="var(--color-accent-ink)"
        opacity=".18"
      />
      <g transform="rotate(-9 250 220)">
        <rect
          x="78"
          y="62"
          width="350"
          height="233"
          rx="24"
          fill="var(--color-yellow)"
          stroke="var(--color-accent-ink)"
          strokeWidth="4"
        />
        <rect
          x="96"
          y="80"
          width="313"
          height="196"
          rx="12"
          fill="var(--color-orange)"
          stroke="var(--color-accent-ink)"
          strokeWidth="3"
        />
        <path
          d="M110 100H393M110 110H393M110 120H393M110 130H393M110 140H393M110 150H393M110 160H393M110 170H393M110 180H393"
          stroke="var(--color-accent-ink)"
          strokeWidth="2"
          opacity=".3"
        />
        <path
          d="M65 221L413 212 446 335Q449 352 431 354L84 365Q66 365 63 346L45 246Q43 226 65 221Z"
          fill="var(--color-yellow)"
          stroke="var(--color-accent-ink)"
          strokeWidth="4"
        />
        <ellipse
          cx="230"
          cy="280"
          rx="130"
          ry="58"
          fill="var(--color-accent-ink)"
        />
        <ellipse
          cx="230"
          cy="278"
          rx="111"
          ry="47"
          fill="none"
          stroke="var(--color-muted)"
          strokeWidth="2"
        />
        <ellipse
          cx="230"
          cy="278"
          rx="94"
          ry="39"
          fill="none"
          stroke="var(--color-muted)"
          strokeWidth="2"
        />
        <ellipse
          cx="230"
          cy="278"
          rx="76"
          ry="31"
          fill="none"
          stroke="var(--color-muted)"
          strokeWidth="2"
        />
        <ellipse
          cx="230"
          cy="278"
          rx="43"
          ry="19"
          fill="var(--color-pink)"
          stroke="var(--color-accent-ink)"
          strokeWidth="2"
        />
        <ellipse
          cx="230"
          cy="278"
          rx="5"
          ry="3"
          fill="var(--color-accent-ink)"
        />
        <path
          d="M379 246L364 292 314 309"
          fill="none"
          stroke="var(--color-accent-ink)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M379 243L364 289 314 306"
          fill="none"
          stroke="#f8f1e6"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle
          cx="379"
          cy="244"
          r="13"
          fill="#f8f1e6"
          stroke="var(--color-accent-ink)"
          strokeWidth="3"
        />
        <rect
          x="179"
          y="353"
          width="93"
          height="23"
          rx="7"
          fill="var(--color-orange)"
          stroke="var(--color-accent-ink)"
          strokeWidth="3"
        />
        <rect
          x="193"
          y="360"
          width="65"
          height="13"
          rx="5"
          fill="#ede3d1"
          stroke="var(--color-accent-ink)"
          strokeWidth="3"
        />
        <circle cx="405" cy="324" r="9" fill="var(--color-accent-ink)" />
      </g>
    </svg>
  );
}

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

  const featured = campaigns[0];
  const totalRaised = campaigns.reduce((sum, c) => sum + c.amount_raised, 0);
  const totalBackers = campaigns.reduce((sum, c) => sum + c.backers_count, 0);

  return (
    <>
      <section className="shell grid gap-12 pb-16 pt-12 lg:grid-cols-[1.12fr_1fr] lg:gap-7 lg:pb-20 lg:pt-16">
        <div className="relative z-10">
          <div className="mb-7 flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-pill bg-orange" />
            <p className="eyebrow">Big things start with a little belief</p>
          </div>
          <motion.h1
            variants={headline}
            initial={reduced ? false : "hidden"}
            animate="visible"
            className="display hero-title"
          >
            {["BACK BOLD", "IDEAS.", "NOT BORING."].map((line, i) => (
              <span
                key={line}
                className={`block overflow-hidden pb-1 ${i === 2 ? "outline-word" : ""}`}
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
            Meet the makers, dreamers, and doers.
            <br className="hidden sm:block" /> Back something you believe in. Or
            put your own wild idea out into the world.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Button href="/explore">Find your next favorite</Button>
            <Link
              href="/create"
              className="inline-flex items-center border-b-2 border-ink py-2 text-sm font-extrabold"
            >
              Or start something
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
        <div className="relative flex items-center pb-5 pt-12 lg:pt-5">
          <Sticker className="absolute -right-1 -top-2 z-20 text-pink lg:-right-3 lg:-top-5" />
          <div className="relative w-full -rotate-3 rounded-card border-[3px] border-ink bg-teal p-5 text-accent-ink shadow-hard">
            <div className="flex justify-between">
              <Pill tone="cream">The next big little thing</Pill>
              <span className="text-3xl" aria-hidden="true">
                ✦
              </span>
            </div>
            <Turntable />
            <div className="divider flex items-end justify-between gap-4 pt-4">
              <div>
                <p className="eyebrow mb-2">On our radar / 001</p>
                <h2 className="display text-3xl md:text-4xl">
                  {featured ? featured.title : "LAUNCH YOUR SPARK."}
                </h2>
              </div>
              <Link
                href={featured ? `/projects/${featured.slug}` : "/create"}
                aria-label={
                  featured ? `Discover ${featured.title}` : "Start a campaign"
                }
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-pill border-[3px] border-accent-ink bg-yellow text-2xl text-accent-ink"
              >
                ✦
              </Link>
            </div>
          </div>
          <Pill
            tone="yellow"
            tilted
            className="absolute -bottom-1 left-7 z-20 px-5 py-2 text-sm"
          >
            100% people-powered ♥
          </Pill>
          <span aria-hidden="true" className="absolute -left-6 top-24 text-6xl">
            ✳
          </span>
        </div>
      </section>
      <Marquee />
      <section className="shell section">
        <Reveal>
          <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow mb-3">
                A little different. A lot of heart.
              </p>
              <h2 className="display text-4xl md:text-5xl">
                SMALL STARTS. BIG SPARKS.
              </h2>
            </div>
            <Link
              href="/explore"
              className="border-b-2 border-ink pb-1 text-sm font-extrabold"
            >
              Explore all projects ✦
            </Link>
          </div>
          {loading ? (
            <div className="grid gap-7 md:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="skeleton h-96 rounded-card border-[3px] border-ink"
                />
              ))}
            </div>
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
              <h3 className="display text-3xl">NO CAMPAIGNS YET.</h3>
              <p className="my-4 text-sm text-muted">
                Be the first creator to launch a live campaign on Boldside.
              </p>
              <Button href="/create">Start the first campaign</Button>
            </Card>
          )}
        </Reveal>
      </section>
      <section className="border-y-[3px] border-ink bg-yellow text-accent-ink">
        <div className="shell section">
          <Reveal>
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 className="display text-4xl md:text-6xl">
                GOOD THINGS.
                <br />
                HAPPEN TOGETHER.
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
                  tone: "bg-pink",
                  icon: "✳",
                },
                {
                  number: "02",
                  title: "Give it a push.",
                  body: "Back a creator in ₹, pick a reward, and help turn a what-if into something real.",
                  tone: "bg-periwinkle",
                  icon: "☺",
                },
                {
                  number: "03",
                  title: "Be part of it.",
                  body: "Follow the journey. Meet the maker. Say “I helped make that happen.”",
                  tone: "bg-teal",
                  icon: "✦",
                },
              ].map((s) => (
                <Card key={s.number} className={`${s.tone} p-6 text-accent-ink`}>
                  <div className="mb-8 flex items-start justify-between">
                    <span className="font-display text-2xl">{s.number}</span>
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
      <section className="shell grid gap-10 py-14 text-center sm:grid-cols-3">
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
          <Card className="relative overflow-hidden bg-periwinkle px-6 py-12 text-center text-accent-ink md:p-14">
            <span
              aria-hidden="true"
              className="absolute left-5 top-4 text-5xl md:left-10 md:top-10"
            >
              ✳
            </span>
            <Pill tone="cream">For the beautifully ambitious</Pill>
            <h2 className="display mx-auto mb-5 mt-7 max-w-3xl text-4xl md:text-6xl">
              THAT IDEA IN YOUR HEAD?
              <br />
              LET’S GET IT OUT THERE.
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
              ✦
            </span>
          </Card>
        </Reveal>
      </section>
    </>
  );
}
