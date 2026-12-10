"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import type { User } from "@supabase/supabase-js";
import { api, getCampaignValidationError } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/supabase";
import {
  categories,
  money,
  tones,
  validateMediaFile,
  type CampaignFormValues,
  type CampaignMedia,
  type CampaignStatus,
} from "@/lib/types";
import { Button, Card, Input, Pill, StepPanel, Stepper } from "./ui";

const initial: CampaignFormValues = {
  title: "",
  description: "",
  category: "Design",
  location: "India",
  tone: "teal",
  story: "",
  goal: "",
  end_date: "",
  rewardTitle: "",
  rewardAmount: "",
  rewardDescription: "",
  status: "active",
};

const steps = ["Basics & media", "Story", "Goal & date", "Rewards", "Preview"];

export function CreateProject() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [campaignLoading, setCampaignLoading] = useState(Boolean(editId));
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState<CampaignFormValues>(initial);
  const [existingMedia, setExistingMedia] = useState<CampaignMedia[]>([]);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [mediaError, setMediaError] = useState("");

  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const savedCampaignId = useRef<string | null>(null);
  const submitting = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      if (!isSupabaseConfigured()) {
        setLoadError(
          "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
        );
        setAuthLoading(false);
        setCampaignLoading(false);
        return;
      }
      try {
        const { user: currentUser } = await api.getSessionAndProfile();
        if (cancelled) return;
        setUser(currentUser);
        setAuthLoading(false);

        if (editId && currentUser) {
          const existing = await api.getCampaignById(editId);
          if (cancelled) return;
          if (!existing) {
            setLoadError("Campaign not found.");
          } else if (existing.user_id !== currentUser.id) {
            setLoadError("You can only edit campaigns you created.");
          } else {
            const reward = existing.rewards[0];
            setForm({
              title: existing.title,
              description: existing.description,
              category: existing.category,
              location: existing.location,
              tone: existing.tone,
              story: existing.story,
              goal: String(existing.goal),
              end_date: existing.end_date.slice(0, 10),
              rewardTitle: reward?.title || "Early supporter",
              rewardAmount: String(reward?.amount || 500),
              rewardDescription:
                reward?.description || "Thank you for backing this project.",
              status: existing.status,
            });
            setExistingMedia(existing.media);
            setCoverImage(existing.cover_image);
          }
          setCampaignLoading(false);
        } else {
          setCampaignLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError((err as Error).message);
          setAuthLoading(false);
          setCampaignLoading(false);
        }
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [editId]);

  function field<K extends keyof CampaignFormValues>(
    key: K,
    value: CampaignFormValues[K],
  ) {
    setForm((d) => ({ ...d, [key]: value }));
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setMediaError("");
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;

    const valid: File[] = [];
    for (const file of selected) {
      const check = validateMediaFile(file);
      if (!check.valid) {
        setMediaError(check.error);
        return;
      }
      valid.push(file);
    }
    setPendingFiles((prev) => [...prev, ...valid]);
    e.target.value = "";
  }

  function removePendingFile(index: number) {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function removeExistingMedia(media: CampaignMedia) {
    if (!editId || !user) return;
    setMediaError("");
    try {
      await api.deleteCampaignMedia(media.id, media.url);
      const next = existingMedia.filter((m) => m.id !== media.id);
      setExistingMedia(next);
      if (coverImage === media.url) {
        const nextCover = next.find((m) => m.type === "image")?.url || null;
        await api.setCoverImage(editId, user.id, nextCover);
        setCoverImage(nextCover);
      }
    } catch (err) {
      setMediaError((err as Error).message);
    }
  }

  async function makeCover(url: string) {
    if (!editId || !user) return;
    setMediaError("");
    try {
      await api.setCoverImage(editId, user.id, url);
      setCoverImage(url);
    } catch (err) {
      setMediaError((err as Error).message);
    }
  }

  async function next(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const validationError = getCampaignValidationError(
      form,
      step,
      Boolean(editId),
    );
    if (validationError) {
      setError(validationError);
      return;
    }
    if (step < 4) {
      setStep(step + 1);
      return;
    }

    if (!user) {
      setError("Please log in to publish your campaign.");
      return;
    }

    if (submitting.current) return;
    submitting.current = true;
    setPublishing(true);
    try {
      let saved;
      const campaignId = editId || savedCampaignId.current;
      if (campaignId) {
        saved = await api.updateCampaign(campaignId, user.id, form);
      } else {
        saved = await api.createCampaign(user.id, form);
        savedCampaignId.current = saved.id;
      }

      if (pendingFiles.length > 0) {
        await api.uploadCampaignMedia(saved.id, user.id, pendingFiles);
      }

      router.push(`/projects/${saved.slug}`);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setPublishing(false);
    } finally {
      submitting.current = false;
    }
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;

  if (authLoading || campaignLoading) {
    return (
      <div className="shell section">
        <div className="mx-auto max-w-3xl">
          <div className="skeleton h-96 rounded-card border-[3px] border-ink" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="shell section">
        <Card className="mx-auto max-w-2xl p-8 text-center">
          <h1 className="display text-3xl">COULDN’T LOAD CAMPAIGN.</h1>
          <p role="alert" className="my-4 text-sm text-danger">
            {loadError}
          </p>
          <Button href="/dashboard">Back to dashboard</Button>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="shell section">
        <Card className="mx-auto max-w-2xl p-8 text-center">
          <p className="eyebrow mb-3">Creators welcome</p>
          <h1 className="display text-4xl">LOG IN TO LAUNCH YOUR SPARK.</h1>
          <p className="my-5 text-sm text-muted">
            Sign in with Email, Google, or GitHub to create campaigns and upload
            images or videos.
          </p>
          <Button href="/login">Log in to continue</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="shell section">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow mb-4">
          {editId ? "Update your campaign" : "Every good thing starts somewhere"}
        </p>
        <h1 className="display text-5xl md:text-6xl">
          {editId ? "EDIT CAMPAIGN." : "LET’S MAKE IT REAL."}
        </h1>
        <p className="mb-10 mt-5 text-lg">
          Your idea. Your people. One brave first step.
        </p>
        <Stepper steps={steps} current={step} />
        <Card className="mb-6 mt-8 p-6 md:p-9">
          <form onSubmit={next}>
            <AnimatePresence mode="wait" initial={false}>
              <StepPanel key={step}>
                <div className="grid gap-6">
                  {step === 0 && (
                    <>
                      <h2 className="display text-3xl">
                        FIRST, THE BIG LITTLE IDEA.
                      </h2>
                      <Input
                        label="Project title"
                        name="title"
                        placeholder="Give your idea a memorable name"
                        value={form.title}
                        onChange={(e) => field("title", e.target.value)}
                        required
                        maxLength={120}
                      />
                      <Input
                        label="One-sentence pitch"
                        name="description"
                        placeholder="What are you making, and why does it matter?"
                        value={form.description}
                        onChange={(e) => field("description", e.target.value)}
                        required
                        maxLength={300}
                      />
                      <div className="grid gap-5 sm:grid-cols-2">
                        <label className="grid gap-2 text-sm font-bold">
                          Category
                          <select
                            name="category"
                            className="field"
                            value={form.category}
                            onChange={(e) =>
                              field(
                                "category",
                                e.target.value as CampaignFormValues["category"],
                              )
                            }
                          >
                            {categories.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-2 text-sm font-bold">
                          Badge accent
                          <select
                            name="tone"
                            className="field"
                            value={form.tone}
                            onChange={(e) =>
                              field(
                                "tone",
                                e.target.value as CampaignFormValues["tone"],
                              )
                            }
                          >
                            {tones.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <Input
                        label="Location"
                        name="location"
                        placeholder="Bengaluru, India"
                        value={form.location}
                        onChange={(e) => field("location", e.target.value)}
                        maxLength={120}
                      />
                      {editId && (
                        <label className="grid gap-2 text-sm font-bold">
                          Campaign status
                          <select
                            name="status"
                            className="field"
                            value={form.status || "active"}
                            onChange={(e) =>
                              field("status", e.target.value as CampaignStatus)
                            }
                          >
                            <option value="active">Active</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </label>
                      )}
                      <div className="rounded-frame border-[3px] border-ink bg-paper p-5">
                        <label className="grid gap-2 text-sm font-bold">
                          Campaign photos & videos (multiple allowed)
                          <input
                            type="file"
                            multiple
                            accept=".jpg,.jpeg,.png,.webp,.mp4,.webm,image/jpeg,image/png,image/webp,video/mp4,video/webm"
                            onChange={handleFileChange}
                            className="text-sm file:mr-4 file:rounded-pill file:border-2 file:border-ink file:bg-yellow file:px-4 file:py-2 file:font-bold file:text-accent-ink"
                          />
                        </label>
                        <p className="mt-2 text-xs text-muted">
                          Images: JPG, PNG, WEBP up to 5 MB each. Videos: MP4,
                          WEBM up to 50 MB each. First image becomes the cover
                          image.
                        </p>
                        {mediaError && (
                          <p
                            role="alert"
                            className="mt-2 text-sm font-bold text-danger"
                          >
                            {mediaError}
                          </p>
                        )}
                        {existingMedia.length > 0 && (
                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            {existingMedia.map((m) => (
                              <div
                                key={m.id}
                                className="rounded-frame border-2 border-ink bg-cream p-3"
                              >
                                {m.type === "image" ? (
                                  <img
                                    src={m.url}
                                    alt="Uploaded campaign media"
                                    className="h-32 w-full rounded-frame object-cover"
                                  />
                                ) : (
                                  <video
                                    src={m.url}
                                    controls
                                    className="h-32 w-full rounded-frame bg-ink object-cover"
                                  />
                                )}
                                <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                                  {m.type === "image" && (
                                    <button
                                      type="button"
                                      onClick={() => makeCover(m.url)}
                                      className="font-bold underline"
                                    >
                                      {coverImage === m.url
                                        ? "✓ Cover image"
                                        : "Set as cover"}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => removeExistingMedia(m)}
                                    className="font-bold text-danger underline"
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {pendingFiles.length > 0 && (
                          <ul className="mt-4 grid gap-2 text-xs">
                            {pendingFiles.map((file, idx) => (
                              <li
                                key={`${file.name}-${idx}`}
                                className="flex items-center justify-between rounded-frame border-2 border-ink bg-cream px-3 py-2"
                              >
                                <span className="truncate font-semibold">
                                  {file.name} (
                                  {(file.size / (1024 * 1024)).toFixed(2)} MB)
                                </span>
                                <button
                                  type="button"
                                  onClick={() => removePendingFile(idx)}
                                  className="ml-3 font-bold text-danger underline"
                                >
                                  Remove
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </>
                  )}
                  {step === 1 && (
                    <>
                      <h2 className="display text-3xl">TELL US YOUR WHY.</h2>
                      <p className="text-sm">
                        Introduce yourself, explain the idea, and share how
                        you’ll make it happen. Be honest about the risks and
                        challenges.
                      </p>
                      <label className="grid gap-2 text-sm font-bold">
                        Your story
                        <textarea
                          name="story"
                          className="field min-h-72"
                          placeholder="It started with a little idea…"
                          value={form.story}
                          onChange={(e) => field("story", e.target.value)}
                          required
                          minLength={30}
                          maxLength={10000}
                        />
                      </label>
                      <p className="text-xs text-muted">
                        At least 30 characters. Your story can grow as your idea
                        does.
                      </p>
                    </>
                  )}
                  {step === 2 && (
                    <>
                      <h2 className="display text-3xl">
                        GIVE YOUR DREAM A NUMBER.
                      </h2>
                      <Input
                        label="Funding goal (₹ INR)"
                        name="goal"
                        type="number"
                        min={100}
                        max={1000000000}
                        step={1}
                        required
                        value={form.goal}
                        onChange={(e) => field("goal", e.target.value)}
                        placeholder="50000"
                      />
                      <Input
                        label="Campaign end date"
                        name="end_date"
                        type="date"
                        min={editId ? undefined : minDate}
                        required
                        value={form.end_date}
                        onInput={(e) =>
                          field("end_date", e.currentTarget.value)
                        }
                        onChange={(e) => field("end_date", e.target.value)}
                      />
                      <p className="rounded-frame border-2 border-ink bg-yellow p-4 text-sm text-accent-ink">
                        Think materials, production, shipping, and a little room
                        for the unexpected. Set a goal you can explain to your
                        backers.
                      </p>
                    </>
                  )}
                  {step === 3 && (
                    <>
                      <h2 className="display text-3xl">A LITTLE THANK YOU.</h2>
                      <p className="text-sm">
                        Create your supporter reward tier. Give your early
                        supporters something to look forward to.
                      </p>
                      <Input
                        label="Reward name"
                        name="rewardTitle"
                        required
                        maxLength={100}
                        value={form.rewardTitle}
                        onChange={(e) => field("rewardTitle", e.target.value)}
                        placeholder="The first-in-line club"
                      />
                      <Input
                        label="Minimum pledge (₹ INR)"
                        name="rewardAmount"
                        type="number"
                        min={1}
                        max={10000000}
                        step={1}
                        required
                        value={form.rewardAmount}
                        onChange={(e) => field("rewardAmount", e.target.value)}
                        placeholder="500"
                      />
                      <label className="grid gap-2 text-sm font-bold">
                        What’s included?
                        <textarea
                          name="rewardDescription"
                          className="field"
                          required
                          maxLength={1000}
                          value={form.rewardDescription}
                          onChange={(e) =>
                            field("rewardDescription", e.target.value)
                          }
                          placeholder="Tell your backers what they’ll receive."
                        />
                      </label>
                    </>
                  )}
                  {step === 4 && (
                    <>
                      <div className="flex flex-wrap gap-3">
                        <Pill tone="teal">Ready for a little belief</Pill>
                        <Pill tone="cream">{form.category}</Pill>
                      </div>
                      <h2 className="display break-words text-3xl">
                        {form.title}
                      </h2>
                      <p className="text-lg">{form.description}</p>
                      <div className="divider flex flex-wrap justify-between gap-4 pt-5">
                        <p>
                          <strong className="font-display text-3xl">
                            {money(Number(form.goal))}
                          </strong>
                          <br />
                          <span className="text-sm">Funding goal</span>
                        </p>
                        <p>
                          <strong>
                            {new Date(
                              `${form.end_date}T12:00:00`,
                            ).toLocaleDateString("en-IN", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </strong>
                          <br />
                          <span className="text-sm">Campaign end date</span>
                        </p>
                      </div>
                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                        {form.story}
                      </p>
                      <Card className="bg-pink p-5 text-accent-ink">
                        <h3 className="font-bold">
                          {form.rewardTitle} ·{" "}
                          {money(Number(form.rewardAmount))}
                        </h3>
                        <p className="mt-2 text-sm">
                          {form.rewardDescription}
                        </p>
                      </Card>
                      <p className="text-sm text-muted">
                        {pendingFiles.length > 0
                          ? `${pendingFiles.length} media file(s) will be uploaded to Supabase Storage.`
                          : "You can add or manage campaign media anytime by editing the campaign."}
                      </p>
                    </>
                  )}
                </div>
              </StepPanel>
            </AnimatePresence>
            {error && (
              <p role="alert" className="mt-5 text-sm font-bold text-danger">
                {error}
              </p>
            )}
            <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t-[3px] border-ink pt-6">
              <button
                type="button"
                onClick={() => {
                  setStep(step - 1);
                  setError("");
                }}
                disabled={step === 0 || publishing}
                className="font-bold underline"
              >
                Back
              </button>
              <Button type="submit" disabled={publishing}>
                {step === 4
                  ? publishing
                    ? editId
                      ? "Saving changes…"
                      : "Publishing…"
                    : editId
                      ? "Save changes"
                      : "Publish campaign"
                  : "Keep going"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
