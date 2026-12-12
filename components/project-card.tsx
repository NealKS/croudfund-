"use client";
import { LogoMark } from "./brand";
import Link from "next/link";
import { Card, Pill, ProgressBar } from "./ui";
import {
  formatShortDate,
  getFundedPercent,
  money,
  type Campaign,
} from "@/lib/types";

export function ProjectCard({ project }: { project: Campaign }) {
  const p = project;
  const percent = getFundedPercent(p.amount_raised, p.goal);
  const coverUrl =
    p.cover_image || p.media.find((m) => m.type === "image")?.url || null;

  return (
    <Card hover className="h-full p-3">
      <Link
        href={`/projects/${p.slug}`}
        className="group flex h-full flex-col rounded-frame"
        aria-label={`View ${p.title}`}
      >
        <div className="relative aspect-[1.45] overflow-hidden rounded-frame border-2 border-ink bg-paper">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={`${p.title} cover`}
              loading="lazy"
              width={700}
              height={480}
              className="photo transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-teal p-6 text-center text-accent-ink">
              <span className="text-4xl" aria-hidden="true">
                <LogoMark className="mx-auto h-12 w-12" />
              </span>
              <p className="mt-2 font-display text-lg font-semibold">
                {p.category}
              </p>
            </div>
          )}
          <div className="absolute bottom-4 left-4">
            <Pill tone={p.tone} tilted>
              {p.category} <LogoMark className="inline-block h-5 w-5 align-middle" />
            </Pill>
          </div>
        </div>
        <div className="flex flex-1 flex-col px-3 pb-3 pt-5">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-muted">
            <span>By {p.creator_name}</span>
            <span>Created {formatShortDate(p.created_at)}</span>
          </div>
          <h3 className="font-display text-xl font-semibold leading-tight tracking-tight">
            {p.title}
          </h3>
          <p className="mb-5 mt-3 line-clamp-2 text-sm leading-relaxed">
            {p.description}
          </p>
          <div className="mt-auto border-t border-ink pt-4">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <span className="font-extrabold">{money(p.amount_raised)}</span>
              <span className="text-xs text-muted">of {money(p.goal)}</span>
            </div>
            <ProgressBar value={percent} label={`${p.title} funding`} />
            <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs font-bold">
              <span>{percent}% funded</span>
              <span>
                {p.backers_count}{" "}
                {p.backers_count === 1 ? "backer" : "backers"}
              </span>
              <span>
                {p.days_left > 0
                  ? `${p.days_left} days left`
                  : `Ended ${formatShortDate(p.end_date)}`}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </Card>
  );
}
