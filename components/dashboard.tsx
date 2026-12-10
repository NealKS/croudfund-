"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { api } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/supabase";
import {
  formatDateTime,
  formatShortDate,
  getFundedPercent,
  money,
  type Campaign,
  type Contribution,
  type Profile,
} from "@/lib/types";
import { Button, Card, Pill, ProgressBar, Stat } from "./ui";

export function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [myCampaigns, setMyCampaigns] = useState<Campaign[]>([]);
  const [myContributions, setMyContributions] = useState<Contribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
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
      const { user: currentUser, profile: currentProfile } =
        await api.getSessionAndProfile();
      setUser(currentUser);
      setProfile(currentProfile);
      if (!currentUser) {
        setMyCampaigns([]);
        setMyContributions([]);
        setLoading(false);
        return;
      }
      const [campaigns, contributions] = await Promise.all([
        api.getMyCampaigns(currentUser.id),
        api.getMyContributions(currentUser.id),
      ]);
      setMyCampaigns(campaigns);
      setMyContributions(contributions);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="shell section">
        <div className="mb-8 skeleton h-20 w-1/2 rounded-frame border-[3px] border-ink" />
        <div className="grid gap-6 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="skeleton h-32 rounded-card border-[3px] border-ink"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="shell section">
        <Card className="p-8 text-center">
          <h1 className="display text-3xl">COULDN’T LOAD DASHBOARD.</h1>
          <p role="alert" className="my-4 text-sm text-danger">
            {error}
          </p>
          <Button onClick={loadDashboard}>Retry</Button>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="shell section">
        <Card className="mx-auto max-w-2xl p-8 text-center">
          <p className="eyebrow mb-3">Your little corner of possibility</p>
          <h1 className="display text-4xl md:text-5xl">
            LOG IN TO SEE YOUR DASHBOARD.
          </h1>
          <p className="my-5 text-sm text-muted">
            Manage the campaigns you created and view your complete contribution
            history.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button href="/login">Log in</Button>
            <Button href="/signup" variant="cream">
              Sign up
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const successfulContributions = myContributions.filter(
    (c) => c.status === "success",
  );
  const totalFunded = successfulContributions.reduce(
    (sum, c) => sum + c.amount,
    0,
  );
  const projectsBackedCount = new Set(
    successfulContributions.map((c) => c.campaign_id),
  ).size;

  const firstName =
    profile?.name?.split(" ")[0] || user.email?.split("@")[0] || "Creator";

  return (
    <div className="shell section">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
        <div>
          <p className="eyebrow mb-3">Your little corner of possibility</p>
          <h1 className="display text-4xl md:text-6xl">
            HEY, {firstName.toUpperCase()}.
          </h1>
        </div>
        <Button href="/create">New campaign</Button>
      </div>

      <div className="mb-10 grid gap-6 sm:grid-cols-3">
        <Card className="bg-teal p-6 text-accent-ink">
          <p className="display text-4xl md:text-5xl">{money(totalFunded)}</p>
          <p className="mt-3 text-sm font-semibold">Total amount I funded</p>
        </Card>
        <Card className="bg-pink p-6 text-accent-ink">
          <Stat value={projectsBackedCount} label="Projects I backed" />
        </Card>
        <Card className="bg-periwinkle p-6 text-accent-ink">
          <Stat value={myCampaigns.length} label="Campaigns I created" />
        </Card>
      </div>

      {/* SECTION A: MY CAMPAIGNS */}
      <section aria-labelledby="my-campaigns-heading" className="mb-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 id="my-campaigns-heading" className="display text-3xl">
            MY CAMPAIGNS.
          </h2>
          <Pill tone="yellow">{myCampaigns.length} total</Pill>
        </div>

        {myCampaigns.length === 0 ? (
          <Card className="p-8 text-center">
            <h3 className="display text-2xl">NO CAMPAIGNS CREATED YET.</h3>
            <p className="my-4 text-sm text-muted">
              Bring your own idea to life and track backers right here.
            </p>
            <Button href="/create">Create your first campaign</Button>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {myCampaigns.map((c) => {
              const percent = getFundedPercent(c.amount_raised, c.goal);
              return (
                <Card key={c.id} className="p-6">
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/projects/${c.slug}`}
                        className="font-display text-xl underline decoration-2 underline-offset-4"
                      >
                        {c.title}
                      </Link>
                      <p className="mt-1 text-xs text-muted">
                        {c.category} · Created {formatShortDate(c.created_at)}
                      </p>
                    </div>
                    <Pill
                      tone={
                        c.status === "active"
                          ? "teal"
                          : c.status === "completed"
                            ? "yellow"
                            : "cream"
                      }
                    >
                      {c.status}
                    </Pill>
                  </div>

                  <div className="mb-2 flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-extrabold">
                      {money(c.amount_raised)} raised
                    </span>
                    <span className="text-muted">of {money(c.goal)} goal</span>
                  </div>
                  <ProgressBar value={percent} label={`${c.title} progress`} />

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
                    <span>{percent}% funded</span>
                    <span>
                      {c.backers_count}{" "}
                      {c.backers_count === 1 ? "backer" : "backers"}
                    </span>
                    <span>
                      {c.days_left > 0
                        ? `${c.days_left} days left`
                        : `Ended ${formatShortDate(c.end_date)}`}
                    </span>
                  </div>

                  <div className="divider mt-5 flex flex-wrap items-center justify-between gap-3 pt-4">
                    <Link
                      href={`/projects/${c.slug}`}
                      className="text-sm font-extrabold underline"
                    >
                      View campaign
                    </Link>
                    <Button href={`/create?edit=${c.id}`} variant="cream">
                      Edit
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION B: MY CONTRIBUTIONS */}
      <section aria-labelledby="my-contributions-heading">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="my-contributions-heading" className="display text-3xl">
              MY CONTRIBUTIONS.
            </h2>
            <p className="mt-1 text-sm text-muted">
              Total funded: <strong>{money(totalFunded)}</strong> across{" "}
              <strong>{projectsBackedCount}</strong>{" "}
              {projectsBackedCount === 1 ? "project" : "projects"}
            </p>
          </div>
          <Pill tone="pink">{myContributions.length} payments</Pill>
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <caption className="sr-only">
                Your contribution payment history
              </caption>
              <thead className="bg-paper">
                <tr>
                  {[
                    "Project",
                    "Amount",
                    "Date",
                    "Payment ID",
                    "Status",
                  ].map((h) => (
                    <th key={h} scope="col" className="px-6 py-4">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {myContributions.map((item) => (
                  <tr key={item.id} className="border-t-2 border-ink">
                    <td className="px-6 py-4 font-bold">
                      {item.campaign ? (
                        <Link
                          href={`/projects/${item.campaign.slug}`}
                          className="underline decoration-1 underline-offset-4"
                        >
                          {item.campaign.title}
                        </Link>
                      ) : (
                        <span>Campaign</span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-extrabold">
                      {money(item.amount)}
                    </td>
                    <td className="px-6 py-4">
                      {formatDateTime(item.created_at)}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs">
                      {item.razorpay_payment_id}
                    </td>
                    <td className="px-6 py-4">
                      <Pill
                        tone={
                          item.status === "success"
                            ? "teal"
                            : item.status === "pending"
                              ? "yellow"
                              : "cream"
                        }
                      >
                        {item.status}
                      </Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {myContributions.length === 0 && (
              <div className="p-8 text-center">
                <p className="mb-4 text-muted">
                  You haven’t backed any projects yet.
                </p>
                <Button href="/explore">Explore campaigns</Button>
              </div>
            )}
          </div>
        </Card>
      </section>

      <div className="mt-8 flex flex-wrap items-center gap-5 text-sm">
        <span>Signed in as {profile?.email || user.email}</span>
        <button
          type="button"
          onClick={async () => {
            await api.signOut();
            await loadDashboard();
          }}
          className="font-bold underline"
        >
          Log out
        </button>
      </div>
    </div>
  );
}
