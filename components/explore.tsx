"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/supabase";
import { categories, type Campaign } from "@/lib/types";
import { Button, Card, Input, Sticker } from "./ui";
import { ProjectCard } from "./project-card";

export function Explore() {
  const [all, setAll] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All projects");
  const [sort, setSort] = useState("Featured");

  async function loadCampaigns() {
    setLoading(true);
    setError("");
    if (!isSupabaseConfigured()) {
      setError(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
      );
      setLoading(false);
      return;
    }
    try {
      const list = await api.getCampaigns();
      setAll(list);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCampaigns();
  }, []);

  const filtered = useMemo(() => {
    const list = all.filter(
      (p) =>
        (category === "All projects" || p.category === category) &&
        `${p.title} ${p.description} ${p.creator_name}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    );
    if (sort === "Trending") {
      list.sort((a, b) => b.backers_count - a.backers_count);
    }
    if (sort === "Ending soon") {
      list.sort((a, b) => a.days_left - b.days_left);
    }
    return list;
  }, [all, search, category, sort]);

  return (
    <div className="shell section">
      <div className="mb-10 flex items-start justify-between gap-5">
        <div>
          <p className="eyebrow mb-4">A whole world of what’s next</p>
          <h1 className="display text-5xl md:text-7xl">FIND YOUR SPARK.</h1>
          <p className="mt-5 max-w-xl text-lg">
            Big dreams. Small teams. Something you’ll believe in.
          </p>
        </div>
        <Sticker
          className="hidden text-yellow sm:block"
          text="GOOD IDEAS. GOOD PEOPLE. GOOD THINGS."
          center="✦"
        />
      </div>
      <div className="max-w-xl">
        <Input
          label="Search projects"
          placeholder="Try “music”, “garden”, or a creator’s name…"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div
        className="my-7 flex flex-wrap gap-3"
        aria-label="Filter by category"
      >
        {["All projects", ...categories].map((c) => (
          <button
            key={c}
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
            className={`rounded-pill border-[3px] border-ink px-4 py-2 text-sm font-bold ${category === c ? "bg-yellow text-accent-ink shadow-press" : "bg-cream text-ink"}`}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-y-[3px] border-ink py-4">
        <p aria-live="polite" className="text-sm font-semibold">
          {loading
            ? "Loading campaigns…"
            : `${filtered.length} ${filtered.length === 1 ? "idea" : "ideas"} worth showing up for`}
        </p>
        <div className="flex gap-2" aria-label="Sort projects">
          {["Featured", "Trending", "Ending soon"].map((s) => (
            <button
              key={s}
              onClick={() => setSort(s)}
              aria-pressed={s === sort}
              className={`rounded-pill px-3 py-2 text-sm font-bold ${s === sort ? "bg-ink text-cream" : ""}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="skeleton h-96 rounded-card border-[3px] border-ink"
            />
          ))}
        </div>
      ) : error ? (
        <Card className="p-8 text-center">
          <p role="alert" className="mb-4 font-bold text-danger">
            {error}
          </p>
          <Button onClick={loadCampaigns}>Try again</Button>
        </Card>
      ) : filtered.length ? (
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      ) : (
        <div className="py-16 text-center">
          <p className="display text-3xl">NO SPARKS HERE. YET.</p>
          <p className="my-4">
            {all.length === 0
              ? "No campaigns have been published yet. Start the first one!"
              : "Try another search or give a different category a go."}
          </p>
          {all.length === 0 ? (
            <Button href="/create">Start a project</Button>
          ) : (
            <button
              onClick={() => {
                setSearch("");
                setCategory("All projects");
              }}
              className="font-extrabold underline"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
