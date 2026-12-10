"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import type { User } from "@supabase/supabase-js";
import { api } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/supabase";
import { loadRazorpayScript } from "@/lib/razorpay";
import {
  formatDateTime,
  formatShortDate,
  getFundedPercent,
  money,
  type Campaign,
  type CampaignMedia,
  type Comment,
  type Profile,
  type Reward,
} from "@/lib/types";
import { confetti, successPop } from "@/lib/motion";
import { Button, Card, Input, Modal, Pill, ProgressBar } from "./ui";

export function ProjectDetail({ slug }: { slug: string }) {
  const [project, setProject] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const [tab, setTab] = useState("Story");
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);

  const [reward, setReward] = useState<Reward | null>(null);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("500");
  const [paying, setPaying] = useState(false);
  const [paymentModalError, setPaymentModalError] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<{
    type: "success" | "error";
    message: string;
    paymentId?: string;
    amount?: number;
  } | null>(null);

  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [comment, setComment] = useState("");
  const [commentPending, setCommentPending] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const reduced = useReducedMotion();

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    if (!isSupabaseConfigured()) {
      setLoadError(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
      );
      setLoading(false);
      return;
    }
    try {
      const [campaign, sessionInfo] = await Promise.all([
        api.getCampaignBySlug(slug),
        api.getSessionAndProfile().catch(() => ({ user: null, profile: null })),
      ]);
      setUser(sessionInfo.user);
      setProfile(sessionInfo.profile);
      setProject(campaign);
      if (campaign) {
        setCommentsLoading(true);
        const commentRows = await api.getComments(campaign.id);
        setComments(commentRows);
        setCommentsLoading(false);
      }
    } catch (err) {
      setLoadError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const galleryItems = useMemo(() => {
    if (!project) return [];
    const items: { id: string; url: string; type: "image" | "video" }[] = [];
    if (project.cover_image) {
      items.push({ id: "cover", url: project.cover_image, type: "image" });
    }
    for (const m of project.media as CampaignMedia[]) {
      if (m.url === project.cover_image && m.type === "image") continue;
      items.push({ id: m.id, url: m.url, type: m.type });
    }
    return items;
  }, [project]);

  const activeMedia =
    galleryItems.find((item) => item.id === selectedMediaId) ||
    galleryItems[0] ||
    null;

  if (loading) {
    return (
      <div className="shell section">
        <div className="skeleton mb-6 h-12 w-2/3 rounded-frame border-[3px] border-ink" />
        <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div className="skeleton aspect-[1.4] rounded-card border-[3px] border-ink" />
          <div className="skeleton h-96 rounded-card border-[3px] border-ink" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="shell section">
        <Card className="p-8 text-center">
          <h1 className="display text-4xl">COULDN’T LOAD CAMPAIGN.</h1>
          <p role="alert" className="my-4 text-sm text-danger">
            {loadError}
          </p>
          <Button onClick={loadData}>Try again</Button>
        </Card>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="shell section">
        <h1 className="display text-5xl">IDEA NOT FOUND.</h1>
        <p className="my-5">
          This campaign could not be found or may have been removed.
        </p>
        <Button href="/explore">Explore projects</Button>
      </div>
    );
  }

  const p = project;
  const percent = getFundedPercent(p.amount_raised, p.goal);

  function startBacking(tier: Reward | null) {
    setReward(tier);
    setAmount(String(tier ? Math.max(1, Math.round(tier.amount)) : 500));
    setPaymentModalError("");
    setPaymentStatus(null);
    setOpen(true);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setPaymentModalError("");

    if (!user) {
      setPaymentModalError("Please log in first to back this project.");
      return;
    }

    const sanitized = amount.trim();
    if (!/^\d+$/.test(sanitized)) {
      setPaymentModalError("Enter a whole rupee amount using numbers only.");
      return;
    }

    const numericAmount = Number(sanitized);
    if (!Number.isFinite(numericAmount) || numericAmount < 1) {
      setPaymentModalError("Minimum contribution amount is ₹1.");
      return;
    }

    if (reward && numericAmount < reward.amount) {
      setPaymentModalError(
        `This reward starts at ${money(reward.amount)}.`,
      );
      return;
    }

    const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
    if (!razorpayKeyId) {
      setPaymentModalError(
        "Razorpay key is not configured (NEXT_PUBLIC_RAZORPAY_KEY_ID).",
      );
      return;
    }

    setPaying(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error(
          "Could not load Razorpay Checkout. Check your network connection and try again.",
        );
      }

      const order = await api.createOrder(p.id, numericAmount);

      // Close native <dialog> before opening Razorpay so top-layer doesn't overlap checkout
      setOpen(false);

      const rzp = new window.Razorpay({
        key: razorpayKeyId,
        amount: order.amount,
        currency: order.currency,
        name: "Boldside",
        description: p.title,
        order_id: order.order_id,
        prefill: {
          name: profile?.name || "",
          email: profile?.email || user.email || "",
        },
        theme: {
          color: "#efbe3a",
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
            setPaymentStatus({
              type: "error",
              message: "Payment cancelled. No amount was charged.",
            });
          },
        },
        handler: async (response) => {
          try {
            await api.verifyPayment({
              campaign_id: p.id,
              amount: numericAmount,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            const refreshed = await api.getCampaignBySlug(slug);
            if (refreshed) setProject(refreshed);
            setPaymentStatus({
              type: "success",
              message: `Thank you! Your ${money(numericAmount)} contribution is confirmed.`,
              paymentId: response.razorpay_payment_id,
              amount: numericAmount,
            });
          } catch (err) {
            setPaymentStatus({
              type: "error",
              message:
                err instanceof Error
                  ? err.message
                  : "Payment verification failed.",
            });
          } finally {
            setPaying(false);
          }
        },
      });

      rzp.on("payment.failed", (resp) => {
        setPaying(false);
        setPaymentStatus({
          type: "error",
          message:
            resp?.error?.description || "Payment failed. Please try again.",
        });
      });

      rzp.open();
    } catch (err) {
      setPaying(false);
      setPaymentModalError((err as Error).message);
    }
  }

  async function postComment(e: React.FormEvent) {
    e.preventDefault();
    setCommentError("");
    if (!user) {
      setCommentError("Please log in to post a comment.");
      return;
    }
    setCommentPending(true);
    try {
      const created = await api.addComment(p.id, user.id, comment);
      setComments((prev) => [created, ...prev]);
      setComment("");
    } catch (err) {
      setCommentError((err as Error).message);
    } finally {
      setCommentPending(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    setCommentError("");
    setDeletingId(commentId);
    try {
      await api.deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      setCommentError((err as Error).message);
    } finally {
      setDeletingId(null);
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
          <Pill tone="cream">Created {formatShortDate(p.created_at)}</Pill>
        </div>
        <h1 className="display max-w-4xl text-4xl md:text-6xl">
          {p.title.endsWith(".") ? p.title : `${p.title}.`}
        </h1>
        <p className="mb-8 mt-4 max-w-2xl text-lg">{p.description}</p>

        {paymentStatus && (
          <Card
            className={`mb-8 p-6 ${paymentStatus.type === "success" ? "bg-teal text-accent-ink" : "bg-cream"}`}
          >
            {paymentStatus.type === "success" ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                    {!reduced &&
                      Array.from({ length: 10 }, (_, i) => (
                        <motion.span
                          key={i}
                          {...confetti(i)}
                          className={`absolute h-2.5 w-1.5 ${["bg-yellow", "bg-pink", "bg-orange", "bg-periwinkle"][i % 4]}`}
                          aria-hidden="true"
                        />
                      ))}
                    <motion.div
                      {...(!reduced ? successPop : {})}
                      className="flex h-12 w-12 items-center justify-center rounded-pill border-[3px] border-accent-ink bg-yellow text-2xl font-bold text-accent-ink"
                    >
                      ✓
                    </motion.div>
                  </div>
                  <div>
                    <p className="font-display text-xl">
                      {paymentStatus.message}
                    </p>
                    {paymentStatus.paymentId && (
                      <p className="mt-1 text-xs font-bold">
                        Payment ID: {paymentStatus.paymentId}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPaymentStatus(null)}
                  className="text-sm font-extrabold underline"
                >
                  Dismiss
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p role="alert" className="font-bold text-danger">
                  {paymentStatus.message}
                </p>
                <button
                  type="button"
                  onClick={() => setPaymentStatus(null)}
                  className="text-sm font-extrabold underline"
                >
                  Dismiss
                </button>
              </div>
            )}
          </Card>
        )}

        <div className="grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="aspect-[1.4] overflow-hidden rounded-card border-[3px] border-ink bg-paper shadow-hard">
              {activeMedia ? (
                activeMedia.type === "video" ? (
                  <video
                    key={activeMedia.id}
                    src={activeMedia.url}
                    controls
                    className="h-full w-full bg-ink object-contain"
                  />
                ) : (
                  <img
                    src={activeMedia.url}
                    alt={`${p.title} visual`}
                    width={1000}
                    height={715}
                    fetchPriority="high"
                    className="photo"
                  />
                )
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-teal p-8 text-center text-accent-ink">
                  <span className="text-5xl" aria-hidden="true">
                    ✳
                  </span>
                  <p className="mt-3 font-display text-2xl">{p.title}</p>
                </div>
              )}
            </div>
            {galleryItems.length > 1 && (
              <div
                className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-6"
                aria-label="Campaign media gallery"
              >
                {galleryItems.map((item) => {
                  const isActive = activeMedia?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedMediaId(item.id)}
                      aria-label={`View campaign ${item.type}`}
                      className={`relative aspect-square overflow-hidden rounded-frame border-[3px] border-ink bg-paper ${isActive ? "shadow-press ring-2 ring-yellow" : "opacity-80 hover:opacity-100"}`}
                    >
                      {item.type === "video" ? (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-periwinkle text-accent-ink">
                          <span className="text-2xl" aria-hidden="true">
                            ▶
                          </span>
                          <span className="text-[10px] font-extrabold uppercase">
                            Video
                          </span>
                        </div>
                      ) : (
                        <img
                          src={item.url}
                          alt={`${p.title} gallery item`}
                          className="photo"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Card className="p-7">
            <p className="eyebrow">A little belief goes a long way</p>
            <p className="display mb-2 mt-5 text-5xl">
              {money(p.amount_raised)}
            </p>
            <p className="mb-6 text-sm">
              pledged of a {money(p.goal)} goal
            </p>
            <ProgressBar value={percent} />
            <p className="mt-3 text-sm font-extrabold">{percent}% funded</p>
            <div className="my-6 grid grid-cols-2 gap-4 border-y-[3px] border-ink py-5">
              <div>
                <p className="font-display text-3xl">{p.backers_count}</p>
                <p className="text-sm">
                  {p.backers_count === 1 ? "backer" : "backers"}
                </p>
              </div>
              <div>
                <p className="font-display text-3xl">{p.days_left}</p>
                <p className="text-sm">
                  {p.days_left === 1 ? "day left" : "days left"} ·{" "}
                  {formatShortDate(p.end_date)}
                </p>
              </div>
            </div>
            <Button
              onClick={() => startBacking(null)}
              disabled={paying || p.status !== "active"}
              className="w-full"
            >
              {paying
                ? "Processing…"
                : p.status !== "active"
                  ? `Campaign ${p.status}`
                  : "Back this project"}
            </Button>
            <div className="divider mt-6 flex items-center gap-3 pt-5">
              {p.creator_avatar ? (
                <img
                  src={p.creator_avatar}
                  alt={p.creator_name}
                  className="h-11 w-11 rounded-pill border-2 border-ink object-cover"
                />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-pill border-2 border-ink bg-pink text-xl text-accent-ink">
                  ☺
                </span>
              )}
              <div>
                <p className="text-xs text-muted">Created with heart by</p>
                <p className="text-sm font-bold">{p.creator_name}</p>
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
              {["Story", "Gallery", "Comments"].map((t, i) => (
                <button
                  key={t}
                  id={`tab-${t}`}
                  role="tab"
                  aria-selected={t === tab}
                  aria-controls={`panel-${t}`}
                  tabIndex={t === tab ? 0 : -1}
                  onKeyDown={(e) => {
                    const tabs = ["Story", "Gallery", "Comments"];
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
                  className={`rounded-t-frame px-4 py-3 text-sm font-bold sm:px-6 ${t === tab ? "bg-yellow text-accent-ink" : ""}`}
                >
                  {t}
                  {t === "Gallery"
                    ? ` (${galleryItems.length})`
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
                    <p
                      key={i}
                      className="mb-5 whitespace-pre-wrap leading-relaxed"
                    >
                      {paragraph}
                    </p>
                  ))}
                  <Card className="mt-8 bg-teal p-6 text-accent-ink">
                    <h3 className="font-display text-xl">
                      Built with you, from the start.
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed">
                      Every contribution helps this independent creator move
                      forward. Backers receive secure Razorpay payment
                      confirmation and full history in their dashboard.
                    </p>
                  </Card>
                </>
              )}
              {tab === "Gallery" &&
                (galleryItems.length > 0 ? (
                  <div className="grid gap-6 sm:grid-cols-2">
                    {galleryItems.map((item) => (
                      <Card key={item.id} className="overflow-hidden p-3">
                        {item.type === "video" ? (
                          <video
                            src={item.url}
                            controls
                            className="aspect-[1.4] w-full rounded-frame border-2 border-ink bg-ink object-contain"
                          />
                        ) : (
                          <img
                            src={item.url}
                            alt={`${p.title} media`}
                            className="aspect-[1.4] w-full rounded-frame border-2 border-ink object-cover"
                          />
                        )}
                      </Card>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted">
                    No photos or videos have been uploaded for this campaign yet.
                  </p>
                ))}
              {tab === "Comments" && (
                <>
                  <h2 className="display mb-5 text-3xl">
                    JOIN THE CONVERSATION.
                  </h2>
                  {user ? (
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
                      {commentError && (
                        <p
                          role="alert"
                          className="my-3 text-sm font-bold text-danger"
                        >
                          {commentError}
                        </p>
                      )}
                      <div className="mt-4">
                        <Button type="submit" disabled={commentPending}>
                          {commentPending ? "Posting…" : "Post comment"}
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <Card className="mb-8 bg-paper p-5">
                      <p className="text-sm">
                        <Link href="/login" className="font-extrabold underline">
                          Log in
                        </Link>{" "}
                        to post a comment and join the conversation.
                      </p>
                    </Card>
                  )}

                  {commentsLoading ? (
                    <div className="grid gap-4">
                      <div className="skeleton h-20 rounded-frame border-2 border-ink" />
                      <div className="skeleton h-20 rounded-frame border-2 border-ink" />
                    </div>
                  ) : comments.length ? (
                    comments.map((c) => (
                      <article key={c.id} className="divider py-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-3">
                            {c.author_avatar ? (
                              <img
                                src={c.author_avatar}
                                alt={c.author_name}
                                className="h-9 w-9 rounded-pill border-2 border-ink object-cover"
                              />
                            ) : (
                              <span className="flex h-9 w-9 items-center justify-center rounded-pill border-2 border-ink bg-yellow text-sm font-extrabold text-accent-ink">
                                {c.author_name.slice(0, 1).toUpperCase()}
                              </span>
                            )}
                            <div>
                              <p className="font-bold">{c.author_name}</p>
                              <p className="text-xs text-muted">
                                {formatDateTime(c.created_at)}
                              </p>
                            </div>
                          </div>
                          {user?.id === c.user_id && (
                            <button
                              type="button"
                              disabled={deletingId === c.id}
                              onClick={() => handleDeleteComment(c.id)}
                              className="text-xs font-extrabold text-danger underline"
                            >
                              {deletingId === c.id ? "Deleting…" : "Delete"}
                            </button>
                          )}
                        </div>
                        <p className="mt-3 break-words">{c.content}</p>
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
                <Card
                  key={r.id}
                  className={`p-6 ${i === 1 ? "bg-pink text-accent-ink" : ""}`}
                >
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
                  <Button
                    onClick={() => startBacking(r)}
                    variant="cream"
                    disabled={paying || p.status !== "active"}
                  >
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
        onClose={() => {
          if (!paying) setOpen(false);
        }}
        title="BACK A BOLD IDEA."
      >
        {!user ? (
          <div className="grid gap-5">
            <p className="text-sm">
              Please log in to complete your contribution with Razorpay and save
              it to your dashboard.
            </p>
            <Button href="/login">Log in to continue</Button>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="grid gap-5">
            <p className="text-sm">
              {reward
                ? `${reward.title} · minimum ${money(reward.amount)}`
                : "Enter the amount you want to contribute in INR (₹)."}
            </p>
            <Input
              label="Contribution amount (₹ INR)"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={amount}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/\D/g, "");
                setAmount(digitsOnly);
              }}
              placeholder="500"
              required
            />
            {paymentModalError && (
              <p role="alert" className="text-sm font-bold text-danger">
                {paymentModalError}
              </p>
            )}
            <Button type="submit" disabled={paying}>
              {paying
                ? "Opening Razorpay…"
                : `Pay ${amount ? money(Number(amount)) : "₹1"} with Razorpay`}
            </Button>
          </form>
        )}
      </Modal>
    </>
  );
}
