"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { api, getDraftError, type Draft } from "@/lib/api";
import { categories, money } from "@/lib/mock";
import { Button, Card, Input, Pill, StepPanel, Stepper } from "./ui";
const initial: Draft = {
  title: "",
  description: "",
  category: "Design",
  story: "",
  goal: "",
  deadline: "",
  rewardTitle: "",
  rewardAmount: "",
  rewardDescription: "",
};
const steps = ["Basics", "Story", "Goal & date", "Rewards", "Preview"];
export function CreateProject() {
  const [draft, setDraft] = useState<Draft>(initial);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const router = useRouter();
  useEffect(() => {
    const stored = api.getDraft();
    if (stored) setDraft(stored);
  }, []);
  function field<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
    setSaved(false);
  }
  function save() {
    try {
      api.saveDraft(draft);
      setSaved(true);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function next(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const fields = new FormData(e.currentTarget as HTMLFormElement);
    const submitted = { ...draft };
    for (const key of Object.keys(draft) as (keyof Draft)[]) {
      const value = fields.get(key);
      if (typeof value === "string") Object.assign(submitted, { [key]: value });
    }
    const validationError = getDraftError(submitted, step);
    if (validationError) {
      setError(validationError);
      return;
    }
    if (step < 4) {
      try {
        setDraft(submitted);
        api.saveDraft(submitted);
        setStep(step + 1);
      } catch (e) {
        setError((e as Error).message);
      }
    } else {
      setPublishing(true);
      try {
        const p = api.publish(submitted);
        router.push(`/projects/${p.slug}`);
      } catch (e) {
        setError((e as Error).message);
        setPublishing(false);
      }
    }
  }
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
  return (
    <div className="shell section">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow mb-4">Every good thing starts somewhere</p>
        <h1 className="display text-5xl md:text-6xl">LET’S MAKE IT REAL.</h1>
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
                        value={draft.title}
                        onChange={(e) => field("title", e.target.value)}
                        required
                        maxLength={70}
                      />
                      <Input
                        label="One-sentence pitch"
                        name="description"
                        placeholder="What are you making, and why does it matter?"
                        value={draft.description}
                        onChange={(e) => field("description", e.target.value)}
                        required
                        maxLength={220}
                      />
                      <label className="grid gap-2 text-sm font-bold">
                        Category
                        <select
                          name="category"
                          className="field"
                          value={draft.category}
                          onChange={(e) =>
                            field(
                              "category",
                              e.target.value as Draft["category"],
                            )
                          }
                        >
                          {categories.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </label>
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
                          value={draft.story}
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
                        label="Funding goal (USD)"
                        name="goal"
                        type="number"
                        min={100}
                        max={10000000}
                        step={1}
                        required
                        value={draft.goal}
                        onChange={(e) => field("goal", e.target.value)}
                        placeholder="10000"
                      />
                      <Input
                        label="Campaign deadline"
                        name="deadline"
                        type="date"
                        min={minDate}
                        required
                        value={draft.deadline}
                        onInput={(e) =>
                          field("deadline", e.currentTarget.value)
                        }
                        onChange={(e) => field("deadline", e.target.value)}
                      />
                      <p className="rounded-frame border-2 border-ink bg-yellow p-4 text-sm">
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
                        Create your first reward. Give your early supporters
                        something to look forward to.
                      </p>
                      <Input
                        label="Reward name"
                        name="rewardTitle"
                        required
                        maxLength={70}
                        value={draft.rewardTitle}
                        onChange={(e) => field("rewardTitle", e.target.value)}
                        placeholder="The first-in-line club"
                      />
                      <Input
                        label="Minimum pledge (USD)"
                        name="rewardAmount"
                        type="number"
                        min={1}
                        max={100000}
                        step={1}
                        required
                        value={draft.rewardAmount}
                        onChange={(e) => field("rewardAmount", e.target.value)}
                        placeholder="25"
                      />
                      <label className="grid gap-2 text-sm font-bold">
                        What’s included?
                        <textarea
                          name="rewardDescription"
                          className="field"
                          required
                          maxLength={1000}
                          value={draft.rewardDescription}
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
                        <Pill tone="cream">{draft.category}</Pill>
                      </div>
                      <h2 className="display break-words text-3xl">
                        {draft.title}
                      </h2>
                      <p className="text-lg">{draft.description}</p>
                      <div className="divider flex flex-wrap justify-between gap-4 pt-5">
                        <p>
                          <strong className="font-display text-3xl">
                            {money(Number(draft.goal))}
                          </strong>
                          <br />
                          <span className="text-sm">Funding goal</span>
                        </p>
                        <p>
                          <strong>
                            {new Date(
                              `${draft.deadline}T12:00:00`,
                            ).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </strong>
                          <br />
                          <span className="text-sm">Campaign deadline</span>
                        </p>
                      </div>
                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                        {draft.story}
                      </p>
                      <Card className="bg-pink p-5">
                        <h3 className="font-bold">
                          {draft.rewardTitle} ·{" "}
                          {money(Number(draft.rewardAmount))}
                        </h3>
                        <p className="mt-2 text-sm">
                          {draft.rewardDescription}
                        </p>
                      </Card>
                      <p className="text-sm text-muted">
                        Publishing creates a demo project in this browser, using
                        a placeholder cover image. You can find it in Explore
                        and your dashboard. No real funds are collected.
                      </p>
                    </>
                  )}
                </div>
              </StepPanel>
            </AnimatePresence>
            {error && (
              <p role="alert" className="mt-5 text-sm text-danger">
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
                    ? "Publishing…"
                    : "Publish demo project"
                  : "Keep going"}
              </Button>
            </div>
          </form>
        </Card>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p aria-live="polite">
            {saved
              ? "✓ Draft saved in this browser."
              : "A little progress is still progress."}
          </p>
          <button onClick={save} className="font-bold underline">
            Save draft
          </button>
        </div>
      </div>
    </div>
  );
}
