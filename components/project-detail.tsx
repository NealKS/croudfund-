"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { api, type Comment } from "@/lib/api";
import { money, type Project, type Reward } from "@/lib/mock";
import { confetti, successPop } from "@/lib/motion";
import { Button, Card, Input, Modal, Pill, ProgressBar } from "./ui";

export function ProjectDetail({
  slug,
  initial,
}: {
  slug: string;
  initial?: Project;
}) {
  const [project, setProject] = useState(initial);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("Story");
  const [reward, setReward] = useState<Reward | null>(null);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("25");
  const [name, setName] = useState("");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [comments, setComments] = useState<Comment[]>([]);
  const [comment, setComment] = useState("");
  const [commentError, setCommentError] = useState("");
  const reduced = useReducedMotion();
  useEffect(() => {
    const p = api.getProject(slug);
    setProject(p);
    setLoaded(true);
    if (p) setComments(api.getComments(p.id));
    setName(api.getSession()?.name || "");
  }, [slug]);
  if (!project)
    return (
      <div className="shell section">
        <h1 className="display text-5xl">
          {loaded ? "IDEA NOT FOUND." : "FINDING YOUR SPARK."}
        </h1>
        <p className="my-5">
          {loaded
            ? "This project may only exist in the browser where it was created."
            : "Loading project details…"}
        </p>
        {loaded && <Button href="/explore">Explore projects</Button>}
      </div>
    );
  const p = project;
  const percent = Math.round((p.raised / p.goal) * 100);
  function startBacking(tier: Reward | null) {
    setReward(tier);
    setAmount(String(tier?.amount || 25));
    setSuccess(false);
    setError("");
    setOpen(true);
  }
  function back(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const value = Number(amount);
    if (reward && value < reward.amount) {
      setError(`This reward starts at ${money(reward.amount)}.`);
      return;
    }
    try {
      api.contribute(p.id, value, name, reward?.title || "No reward");
      setProject(api.getProject(slug));
      setSuccess(true);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function postComment(e: React.FormEvent) {
    e.preventDefault();
    setCommentError("");
    try {
      api.addComment(p.id, comment);
      setComments(api.getComments(p.id));
      setComment("");
    } catch (e) {
      setCommentError((e as Error).message);
    }
  }
  return (
    <>
      <div className="shell py-10">
        <Link href="/explore" className="text-sm font-bold underline">
          All projects
        </Link>
        <div className="mb-8 mt-8 flex flex-wrap gap-3">
          <Pill tone={p.tone}>{p.category}</Pill>
          <Pill tone="cream">{p.location}</Pill>
        </div>
        <h1 className="display max-w-4xl text-4xl md:text-6xl">
          {p.title.endsWith(".") ? p.title : `${p.title}.`}
        </h1>
        <p className="mb-8 mt-4 max-w-2xl text-lg">{p.description}</p>
        <div className="grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div className="aspect-[1.4] overflow-hidden rounded-card border-[3px] border-ink shadow-hard">
            <img
              src={p.image}
              alt={p.imageAlt}
              width={1000}
              height={715}
              fetchPriority="high"
              className="photo"
            />
          </div>
          <Card className="p-7">
            <p className="eyebrow">A little belief goes a long way</p>
            <p className="display mb-2 mt-5 text-5xl">{money(p.raised)}</p>
            <p className="mb-6 text-sm">pledged of a {money(p.goal)} goal</p>
            <ProgressBar value={percent} />
            <p className="mt-3 text-sm font-extrabold">{percent}% funded</p>
            <div className="my-6 grid grid-cols-2 border-y-[3px] border-ink py-5">
              <div>
                <p className="font-display text-3xl">{p.backers}</p>
                <p className="text-sm">backers</p>
              </div>
              <div>
                <p className="font-display text-3xl">{p.daysLeft}</p>
                <p className="text-sm">days to go</p>
              </div>
            </div>
            <Button onClick={() => startBacking(null)} className="w-full">
              Back this project
            </Button>
            <p className="mt-5 text-xs leading-relaxed text-muted">
              This is a demo pledge. No money is charged. Rewards and delivery
              dates are illustrative.
            </p>
            <div className="divider mt-6 flex items-center gap-3 pt-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-pill border-2 border-ink bg-pink text-xl">
                ☺
              </span>
              <div>
                <p className="text-xs text-muted">Created with heart by</p>
                <p className="text-sm font-bold">{p.creator}</p>
              </div>
            </div>
          </Card>
        </div>
        <div className="mt-14 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <div
              role="tablist"
              aria-label="Project information"
              className="mb-8 flex gap-1 border-b-[3px] border-ink"
            >
              {["Story", "Updates", "Comments"].map((t, i) => (
                <button
                  key={t}
                  id={`tab-${t}`}
                  role="tab"
                  aria-selected={t === tab}
                  aria-controls={`panel-${t}`}
                  tabIndex={t === tab ? 0 : -1}
                  onKeyDown={(e) => {
                    const tabs = ["Story", "Updates", "Comments"];
                    let next = i;
                    if (e.key === "ArrowRight") next = (i + 1) % 3;
                    else if (e.key === "ArrowLeft") next = (i + 2) % 3;
                    else if (e.key === "Home") next = 0;
                    else if (e.key === "End") next = 2;
                    else return;
                    e.preventDefault();
                    setTab(tabs[next]);
                    document.getElementById(`tab-${tabs[next]}`)?.focus();
                  }}
                  onClick={() => setTab(t)}
                  className={`rounded-t-frame px-4 py-3 text-sm font-bold sm:px-6 ${t === tab ? "bg-yellow" : ""}`}
                >
                  {t}
                  {t === "Updates"
                    ? ` (${p.updates.length})`
                    : t === "Comments"
                      ? ` (${comments.length})`
                      : ""}
                </button>
              ))}
            </div>
            <div
              id={`panel-${tab}`}
              role="tabpanel"
              aria-labelledby={`tab-${tab}`}
              tabIndex={0}
            >
              {tab === "Story" && (
                <>
                  <h2 className="display mb-6 text-3xl">
                    A SMALL IDEA. A BIG WHY.
                  </h2>
                  {p.story.split("\n\n").map((paragraph, i) => (
                    <p key={i} className="mb-5 leading-relaxed">
                      {paragraph}
                    </p>
                  ))}
                  <Card className="mt-8 bg-teal p-6">
                    <h3 className="font-display text-xl">
                      Built with you, from the start.
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed">
                      Every pledge helps this independent creator move forward.
                      Follow the updates for milestones, challenges, and the
                      little wins along the way.
                    </p>
                  </Card>
                </>
              )}
              {tab === "Updates" &&
                (p.updates.length ? (
                  p.updates.map((u) => (
                    <article
                      key={u.title}
                      className="mb-6 rounded-card border-[3px] border-ink bg-cream p-6"
                    >
                      <p className="mb-3 text-xs font-bold text-muted">
                        {u.date}
                      </p>
                      <h3 className="font-display text-xl">{u.title}</h3>
                      <p className="mt-4 leading-relaxed">{u.body}</p>
                    </article>
                  ))
                ) : (
                  <p>No updates yet. The journey is just beginning.</p>
                ))}
              {tab === "Comments" && (
                <>
                  <h2 className="display mb-5 text-3xl">
                    JOIN THE CONVERSATION.
                  </h2>
                  <form onSubmit={postComment} className="mb-8">
                    <label className="grid gap-2 text-sm font-bold">
                      Your comment
                      <textarea
                        className="field"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        required
                        maxLength={1000}
                        placeholder="Send the creator a little encouragement…"
                      />
                    </label>
                    <p className="my-3 text-xs text-muted">
                      Use a{" "}
                      <Link href="/login" className="underline">
                        demo login
                      </Link>{" "}
                      to comment. Comments are saved in this browser.
                    </p>
                    {commentError && (
                      <p role="alert" className="mb-3 text-sm text-danger">
                        {commentError}
                      </p>
                    )}
                    <Button type="submit">Post comment</Button>
                  </form>
                  {comments.length ? (
                    comments.map((c) => (
                      <article key={c.id} className="divider py-5">
                        <p className="font-bold">
                          {c.name}{" "}
                          <span className="ml-2 text-xs font-normal text-muted">
                            {new Date(c.date).toLocaleDateString()}
                          </span>
                        </p>
                        <p className="mt-2 break-words">{c.body}</p>
                      </article>
                    ))
                  ) : (
                    <p className="text-muted">
                      Be the first to cheer this idea on.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
          <aside>
            <h2 className="display mb-6 text-3xl">PICK YOUR PERK.</h2>
            <div className="grid gap-6">
              {p.rewards.map((r, i) => (
                <Card key={r.id} className={`p-6 ${i === 1 ? "bg-pink" : ""}`}>
                  {i === 1 && <Pill tone="yellow">Crowd favorite ✦</Pill>}
                  <p className="display my-4 text-3xl">
                    {money(r.amount)}
                    <span className="font-body text-sm tracking-normal">
                      {" "}
                      or more
                    </span>
                  </p>
                  <h3 className="font-extrabold">{r.title}</h3>
                  <p className="mb-5 mt-3 text-sm leading-relaxed">
                    {r.description}
                  </p>
                  <p className="divider mb-5 pt-4 text-xs">
                    <strong>Estimated delivery</strong>
                    <br />
                    {r.delivery}
                  </p>
                  <Button onClick={() => startBacking(r)} variant="cream">
                    Choose this reward
                  </Button>
                </Card>
              ))}
            </div>
          </aside>
        </div>
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={success ? "YOU MADE A LITTLE MAGIC." : "BACK A BOLD IDEA."}
      >
        {success ? (
          <div className="text-center">
            <div className="relative mx-auto my-8 flex h-20 w-20 items-center justify-center">
              {!reduced &&
                Array.from({ length: 14 }, (_, i) => (
                  <motion.span
                    key={i}
                    {...confetti(i)}
                    className={`absolute h-3 w-2 ${["bg-yellow", "bg-teal", "bg-pink", "bg-orange"][i % 4]}`}
                    aria-hidden="true"
                  />
                ))}
              <motion.div
                {...(!reduced ? successPop : {})}
                className="flex h-20 w-20 items-center justify-center rounded-pill border-[3px] border-ink bg-teal text-5xl"
              >
                ✓
              </motion.div>
            </div>
            <p className="font-bold">
              Your {money(Number(amount))} demo pledge is in!
            </p>
            <p className="my-5 text-sm">
              Thanks for showing up for {p.creator}. No money was charged.
            </p>
            <Button onClick={() => setOpen(false)}>Keep the good going</Button>
          </div>
        ) : (
          <form onSubmit={back} className="grid gap-5">
            <p className="text-sm">
              {reward
                ? `${reward.title} · minimum ${money(reward.amount)}`
                : "No reward needed. Just a little support."}
            </p>
            <Input
              label="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={80}
              autoComplete="name"
            />
            <Input
              label="Pledge amount (USD)"
              type="number"
              min={reward?.amount || 1}
              max={100000}
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <p className="rounded-frame border-2 border-ink bg-paper p-3 text-xs leading-relaxed">
              Demo only. This records a pledge in your browser. No card details
              or payment are collected.
            </p>
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <Button type="submit">Confirm demo pledge</Button>
          </form>
        )}
      </Modal>
    </>
  );
}
