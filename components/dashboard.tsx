"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, type Contribution, type Session } from "@/lib/api";
import { money, projects, type Project } from "@/lib/mock";
import { Button, Card, Pill, ProgressBar, Stat } from "./ui";
const sampleBackers = [
  {
    id: "s1",
    name: "Jordan Lee",
    amount: 65,
    date: "2026-12-08",
    reward: "The early bird",
  },
  {
    id: "s2",
    name: "Charlie Kim",
    amount: 120,
    date: "2026-12-07",
    reward: "The all-in crew",
  },
  {
    id: "s3",
    name: "Morgan Fox",
    amount: 15,
    date: "2026-12-06",
    reward: "The high five",
  },
];
export function Dashboard() {
  const [own, setOwn] = useState<Project[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    setOwn(api.getMyProjects());
    setContributions(api.getContributions());
    setSession(api.getSession());
  }, []);
  const isSample = own.length === 0;
  const list = isSample ? [projects[0]] : own;
  const raised = list.reduce((n, p) => n + p.raised, 0);
  const backers = list.reduce((n, p) => n + p.backers, 0);
  const rows = isSample
    ? sampleBackers
    : contributions.filter((c) => own.some((p) => p.id === c.projectId));
  const realWeeks = Array.from({ length: 6 }, (_, i) => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (5 - i) * 7 - 6);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return rows.reduce((sum, c) => {
      const date = new Date(c.date);
      return date >= start && date < end ? sum + c.amount : sum;
    }, 0);
  });
  const values = isSample ? [1800, 3200, 2800, 5100, 4600, 7360] : realWeeks;
  const max = Math.max(...values, 1);
  return (
    <div className="shell section">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
        <div>
          <p className="eyebrow mb-3">Your little corner of possibility</p>
          <h1 className="display text-4xl md:text-6xl">
            HEY, {session?.name.split(" ")[0] || "CREATOR"}.
          </h1>
        </div>
        <Button href="/create">New project</Button>
      </div>
      {isSample && (
        <p className="mb-7 rounded-frame border-2 border-ink bg-yellow px-5 py-3 text-sm">
          <strong>Sample dashboard.</strong> Publish your first demo project to
          see your own activity here.
        </p>
      )}
      <div className="mb-8 grid gap-6 sm:grid-cols-3">
        <Card className="bg-teal p-6">
          <Stat
            value={raised}
            prefix="$"
            label={isSample ? "Sample funds raised" : "Total demo funds raised"}
          />
        </Card>
        <Card className="bg-pink p-6">
          <Stat
            value={backers}
            label={isSample ? "Sample backers" : "Your demo backers"}
          />
        </Card>
        <Card className="bg-periwinkle p-6">
          <Stat
            value={list.length}
            label={isSample ? "Sample project" : "Your projects"}
          />
        </Card>
      </div>
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <Card className="p-6">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <h2 className="display text-2xl">A LITTLE MOMENTUM.</h2>
            <Pill tone="cream">Last 6 weeks</Pill>
          </div>
          <div
            role="img"
            aria-label={`Weekly ${isSample ? "sample" : "demo"} funds raised: ${values.map((v, i) => `week ${i + 1}, ${money(v)}`).join("; ")}`}
            className="chart-grid flex h-56 items-end gap-3 border-b-[3px] border-ink pt-6"
          >
            {values.map((v, i) => (
              <div
                key={i}
                className="flex h-full flex-1 flex-col justify-end text-center"
              >
                <span className="mb-2 text-xs font-bold">{money(v)}</span>
                <div
                  style={{
                    height: `${Math.max(v > 0 ? 4 : 0, (v / max) * 85)}%`,
                  }}
                  className={`min-h-0 rounded-t-frame border-x-2 border-t-2 border-ink ${i === 5 ? "bg-orange" : "bg-yellow"}`}
                />
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-3 text-center text-xs text-muted">
            {values.map((_, i) => (
              <span key={i} className="flex-1">
                {i === 5 ? "This week" : `${5 - i}w ago`}
              </span>
            ))}
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="display mb-6 text-2xl">
            {isSample ? "SAMPLE PROJECT." : "YOUR PROJECTS."}
          </h2>
          <div className="grid gap-5">
            {list.map((p) => (
              <article
                key={p.id}
                className="border-b-2 border-ink pb-5 last:border-0"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <Link
                    href={`/projects/${p.slug}`}
                    className="font-extrabold underline decoration-1 underline-offset-4"
                  >
                    {p.title}
                  </Link>
                  <Pill tone="teal">Live</Pill>
                </div>
                <ProgressBar value={(p.raised / p.goal) * 100} />
                <div className="mt-3 flex justify-between text-xs font-bold">
                  <span>
                    {money(p.raised)} of {money(p.goal)}
                  </span>
                  <span>{p.daysLeft} days left</span>
                </div>
              </article>
            ))}
          </div>
        </Card>
      </div>
      <Card className="mt-8 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-ink p-6">
          <h2 className="display text-2xl">THE PEOPLE BEHIND IT.</h2>
          <Pill tone="pink">
            {isSample ? "Sample activity" : `${rows.length} demo pledges`}
          </Pill>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[550px] text-left text-sm">
            <caption className="sr-only">
              {isSample
                ? "Sample recent backers"
                : "Recent backers of your projects"}
            </caption>
            <thead className="bg-paper">
              <tr>
                {["Backer", "Reward", "Pledge", "Date"].map((h) => (
                  <th key={h} scope="col" className="px-6 py-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-t-2 border-ink">
                  <td className="px-6 py-4 font-bold">{c.name}</td>
                  <td className="px-6 py-4">{c.reward}</td>
                  <td className="px-6 py-4 font-extrabold">
                    {money(c.amount)}
                  </td>
                  <td className="px-6 py-4">
                    {new Date(c.date).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && (
            <p className="p-8 text-center text-muted">
              Your first supporter is out there. Share your idea and start the
              conversation.
            </p>
          )}
        </div>
      </Card>
      {session && (
        <div className="mt-8 flex flex-wrap items-center gap-5 text-sm">
          <span>Demo session: {session.email}</span>
          <button
            onClick={() => {
              try {
                api.signOut();
                setSession(null);
              } catch (e) {
                setError((e as Error).message);
              }
            }}
            className="font-bold underline"
          >
            Log out
          </button>
          {error && (
            <p role="alert" className="text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
