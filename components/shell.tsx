"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { MotionConfig, motion, useReducedMotion } from "framer-motion";
import { pageTransition } from "@/lib/motion";
import { Button } from "./ui";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const reduced = useReducedMotion();
  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main"
        className="fixed left-4 top-4 z-[110] -translate-y-24 rounded-pill border-[3px] border-ink bg-yellow px-5 py-3 focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="shell flex min-h-24 items-center justify-between gap-4 border-b-[3px] border-ink">
        <Link
          href="/"
          aria-label="Boldside home"
          className="flex items-center gap-2 font-display text-2xl tracking-tighter md:text-3xl"
        >
          <span className="text-4xl" aria-hidden="true">
            ✳
          </span>{" "}
          boldside<span className="-ml-2 text-orange">.</span>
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
        <div className="hidden md:block">
          <Button href="/login" variant="cream">
            Log in
          </Button>
        </div>
        <button
          aria-label={menu ? "Close menu" : "Open menu"}
          aria-expanded={menu}
          aria-controls="mobile-nav"
          onClick={() => setMenu(!menu)}
          className="rounded-pill border-[3px] border-ink bg-yellow px-4 py-2 font-bold md:hidden"
        >
          {menu ? "Close ×" : "Menu ☰"}
        </button>
      </header>
      {menu && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="shell grid gap-4 border-b-[3px] border-ink py-5 md:hidden"
        >
          {[
            ["/", "Home"],
            ["/explore", "Explore projects"],
            ["/create", "Start a project"],
            ["/dashboard", "Dashboard"],
            ["/login", "Log in"],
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
        </nav>
      )}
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
    <footer className="border-t-[3px] border-ink">
      <div className="shell flex flex-col justify-between gap-8 py-12 md:flex-row">
        <div>
          <Link href="/" className="font-display text-3xl tracking-tighter">
            ✳ boldside.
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
        <span>Demo platform · No real payments processed</span>
      </div>
    </footer>
  );
}
