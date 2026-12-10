"use client";
import Link from "next/link";
import { Card, Pill, ProgressBar } from "./ui";
import { money, type Project } from "@/lib/mock";
export function ProjectCard({ project }: { project: Project }) {
  const p = project;
  const percent = Math.round((p.raised / p.goal) * 100);
  return (
    <Card hover className="h-full p-3">
      <Link
        href={`/projects/${p.slug}`}
        className="group flex h-full flex-col rounded-frame"
        aria-label={`View ${p.title}`}
      >
        <div className="relative aspect-[1.45] overflow-hidden rounded-frame border-2 border-ink">
          <img
            src={p.image}
            alt={p.imageAlt}
            loading="lazy"
            width={700}
            height={480}
            className="photo transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute bottom-4 left-4">
            <Pill tone={p.tone} tilted>
              {p.category} ✦
            </Pill>
          </div>
        </div>
        <div className="flex flex-1 flex-col px-3 pb-3 pt-6">
          <p className="mb-2 text-xs font-semibold text-muted">
            By {p.creator}
          </p>
          <h3 className="font-display text-xl leading-tight tracking-tight">
            {p.title}
          </h3>
          <p className="mb-5 mt-3 line-clamp-2 text-sm leading-relaxed">
            {p.description}
          </p>
          <div className="mt-auto">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <span className="font-extrabold">{money(p.raised)}</span>
              <span className="text-xs text-muted">of {money(p.goal)}</span>
            </div>
            <ProgressBar value={percent} label={`${p.title} funding`} />
            <div className="mt-3 flex justify-between text-xs font-bold">
              <span>{percent}% funded</span>
              <span>{p.daysLeft} days left</span>
            </div>
          </div>
        </div>
      </Link>
    </Card>
  );
}
