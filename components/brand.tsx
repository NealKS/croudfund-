"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { brandDraw, brandOrbit, introExit } from "@/lib/motion";

export function LogoMark({ animated = false, className = "h-10 w-10" }: { animated?: boolean; className?: string }) {
  const reduced = useReducedMotion();
  const moving = animated && !reduced;
  return (
    <svg viewBox="0 0 128 128" aria-hidden="true" className={className} fill="none">
      <motion.path
        d="M35 99V29H65C93 29 93 63 65 63H35"
        stroke="var(--color-ink)" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"
        {...(moving ? brandDraw(0) : {})}
      />
      <motion.path
        d="M35 99H67C96 99 96 63 67 63H53"
        stroke="var(--color-ink)" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"
        {...(moving ? brandDraw(0.12) : {})}
      />
      <motion.path
        d="M47 83L70 44"
        stroke="var(--color-yellow)" strokeWidth="8" strokeLinecap="round"
        {...(moving ? brandDraw(0.24) : {})}
      />
      {moving && <motion.circle cx="106" cy="22" r="5" fill="var(--color-orange)" {...brandOrbit} />}
    </svg>
  );
}

export function BrandLogo() {
  return <span className="inline-flex items-center gap-1 font-display text-2xl font-bold tracking-tighter md:text-3xl"><LogoMark />boldside<span className="-ml-1 text-orange">.</span></span>;
}

export function BrandLoading({ compact = false }: { compact?: boolean }) {
  return (
    <div role="status" className={`flex flex-col items-center justify-center text-center ${compact ? "py-7" : "min-h-80 py-12"}`}>
      <LogoMark animated className={compact ? "h-20 w-20" : "h-32 w-32"} />
      <p className="mt-3 font-display text-xl font-semibold tracking-tight">A little possibility, loading…</p>
      <span className="mt-2 text-sm text-muted">Good things are coming together.</span>
    </div>
  );
}

export function BrandIntro() {
  const [visible, setVisible] = useState(true);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) { setVisible(false); return; }
    const timer = window.setTimeout(() => setVisible(false), 1750);
    return () => window.clearTimeout(timer);
  }, [reduced]);
  return (
    <AnimatePresence>
      {visible && !reduced && (
        <motion.div className="brand-intro fixed inset-0 z-[100] grid place-items-center bg-cream" initial={false} {...introExit}>
          <div className="px-6 text-center">
            <LogoMark animated className="mx-auto h-36 w-36 sm:h-44 sm:w-44" />
            <p className="mt-3 font-display text-4xl font-bold tracking-tighter">boldside<span className="text-orange">.</span></p>
            <p className="mt-3 text-sm text-muted">Little ideas. Big possibilities.</p>
            <button type="button" className="mt-8 rounded-pill border-2 border-ink bg-yellow px-5 py-2 text-xs font-semibold text-accent-ink" onClick={() => setVisible(false)}>Skip intro ↗</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
