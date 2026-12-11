"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import type { User } from "@supabase/supabase-js";
import { api } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/supabase";
import { menuMotion, pageTransition } from "@/lib/motion";
import { ScrollProgress } from "./creative-canvas";
import { Button } from "./ui";
import { BrandIntro, BrandLogo } from "./brand";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setDark(isDark);
    setMounted(true);

    if (!isSupabaseConfigured()) return;
    api
      .getSessionAndProfile()
      .then(({ user: u }) => setUser(u))
      .catch(() => setUser(null));

    const unsubscribe = api.onAuthStateChange((u) => {
      setUser(u);
    });
    return unsubscribe;
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  }

  async function handleLogout() {
    try {
      await api.signOut();
      setUser(null);
      setMenu(false);
      router.push("/");
    } catch {
      // ignore
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <BrandIntro />
      <ScrollProgress />
      <a
        href="#main"
        className="fixed left-4 top-4 z-[110] -translate-y-24 rounded-pill border-2 border-ink bg-yellow px-5 py-3 text-accent-ink focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="shell site-header flex items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="Boldside home"
          className="flex items-center gap-2 font-display text-2xl tracking-tighter md:text-3xl"
        >
          <BrandLogo />
        </Link>
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-8 md:flex"
        >
          {[
            ["/explore", "Explore projects"],
            ["/create", "Start a project"],
            ["/dashboard", "Dashboard"],
          ].map(([url, title]) => (
            <Link
              key={url}
              href={url}
              className="nav-link"
              aria-current={pathname === url ? "page" : undefined}
            >
              {title}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            title={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex min-h-12 items-center gap-2 rounded-pill border-2 border-ink bg-cream px-4 py-2 text-xs font-semibold shadow-press"
          >
            <span aria-hidden="true">{mounted && dark ? "☀" : "☾"}</span>
            <span>{mounted && dark ? "Light" : "Dark"}</span>
          </button>
          {user ? (
            <Button onClick={handleLogout} variant="cream">
              Log out
            </Button>
          ) : (
            <Button href="/login" variant="cream">
              Log in
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="rounded-pill border-2 border-ink bg-cream px-3 py-2 text-sm font-bold"
          >
            {mounted && dark ? "☀" : "☾"}
          </button>
          <button
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
            aria-controls="mobile-nav"
            onClick={() => setMenu(!menu)}
            className="rounded-pill border-2 border-ink bg-yellow px-4 py-2 font-bold text-accent-ink"
          >
            {menu ? "Close ×" : "Menu ☰"}
          </button>
        </div>
      </header>
      <AnimatePresence>
      {menu && (
        <motion.nav
          {...(!reduced ? menuMotion : {})}
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="shell grid gap-4 border-b-[3px] border-ink py-5 md:hidden"
        >
          {[
            ["/", "Home"],
            ["/explore", "Explore projects"],
            ["/create", "Start a project"],
            ["/dashboard", "Dashboard"],
          ].map(([url, title]) => (
            <Link
              key={url}
              href={url}
              onClick={() => setMenu(false)}
              className="font-bold"
            >
              {title}
            </Link>
          ))}
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="text-left font-bold underline"
            >
              Log out
            </button>
          ) : (
            <Link
              href="/login"
              onClick={() => setMenu(false)}
              className="font-bold"
            >
              Log in
            </Link>
          )}
        </motion.nav>
      )}
      </AnimatePresence>
      <motion.main
        id="main"
        key={pathname}
        {...(!reduced ? pageTransition : {})}
      >
        {children}
      </motion.main>
      <Footer />
    </MotionConfig>
  );
}
function Footer() {
  return (
    <footer className="border-t-2 border-ink">
      <div className="shell flex flex-col justify-between gap-8 py-12 md:flex-row">
        <div>
          <Link href="/" className="font-display text-3xl tracking-tighter">
            <BrandLogo />
          </Link>
          <p className="mt-3 max-w-xs text-sm">
            A little belief goes a long way.
            <br />
            Independent ideas. Collective possibility.
          </p>
        </div>
        <div className="flex flex-wrap gap-12 text-sm">
          <div className="grid gap-3">
            <p className="eyebrow">Make your move</p>
            <Link href="/explore">Explore projects</Link>
            <Link href="/create">Start a project</Link>
          </div>
          <div className="grid gap-3">
            <p className="eyebrow">Your little corner</p>
            <Link href="/dashboard">Creator dashboard</Link>
            <Link href="/signup">Join the community</Link>
          </div>
        </div>
        <p className="max-w-52 text-sm text-muted">
          Built for the ideas that won’t leave you alone. ✦
        </p>
      </div>
      <div className="shell flex flex-wrap justify-between gap-3 border-t-2 border-ink py-5 text-xs font-semibold">
        <span>
          © {new Date().getFullYear()} Boldside. Made of possibilities.
        </span>
        <span>Supabase backed · Razorpay Test Mode</span>
      </div>
      <div className="border-t-2 border-ink bg-teal text-accent-ink">
        <div className="shell flex flex-col gap-6 py-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wide">Designed & built by</p>
            <a href="https://www.linkedin.com/in/neal-kottilingal-aa9bbb320/" target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-display text-3xl font-semibold underline decoration-2 underline-offset-4">Neal SK ↗</a>
          </div>
          <nav aria-label="Connect with Neal SK" className="flex flex-wrap gap-3">
            <a href="mailto:neal.kottilingal.in@gmail.com" className="builder-link inline-flex max-w-full items-center gap-2 rounded-button border-2 border-accent-ink bg-yellow px-4 py-3 text-sm font-semibold"><span aria-hidden="true">✉</span><span className="break-all">neal.kottilingal.in@gmail.com</span></a>
            <a href="https://www.instagram.com/i.am.nealsk/" target="_blank" rel="noopener noreferrer" aria-label="Instagram: i.am.nealsk" className="builder-link inline-flex items-center gap-2 rounded-button border-2 border-accent-ink bg-pink px-4 py-3 text-sm font-semibold">Instagram · @i.am.nealsk ↗</a>
            <a href="https://www.linkedin.com/in/neal-kottilingal-aa9bbb320/" target="_blank" rel="noopener noreferrer" className="builder-link inline-flex items-center gap-2 rounded-button border-2 border-accent-ink bg-periwinkle px-4 py-3 text-sm font-semibold">LinkedIn ↗</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
