"use client";

import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { introExit } from "@/lib/motion";

export function LogoMark({ animated = false, className = "h-10 w-10" }: { animated?: boolean; className?: string }) {
  const id = useId().replaceAll(":", "");
  const reduced = useReducedMotion();
  const moving = animated && !reduced;
  return (
    <span aria-hidden="true" className={`relative inline-block shrink-0 align-middle ${className}`}>
      {["pink", "periwinkle"].map((tone, index) => (
        <span key={tone} className={`absolute inset-0 ${index ? "brand-gradient-overlay" : ""}`}>
          <svg width="0" height="0" className="absolute" focusable="false">
            <defs>
              <filter id={`${id}-${tone}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                <feFlood floodColor={`var(--color-${tone})`} />
                <feComposite in2="SourceAlpha" operator="in" />
              </filter>
            </defs>
          </svg>
          <img
            src={moving ? "/brand/logo-motion.webp" : "/brand/logo-still.png"}
            alt="" width={400} height={400}
            className={`block h-full w-full ${moving ? "brand-image-animated" : ""}`}
            style={{ filter: `url(#${id}-${tone})` }}
          />
          {moving && <img src="/brand/logo-still.png" alt="" width={400} height={400} className="brand-image-fallback h-full w-full" style={{ filter: `url(#${id}-${tone})` }} />}
        </span>
      ))}
    </span>
  );
}

export function BrandLogo() {
  return <span className="inline-flex items-center gap-1 font-display text-2xl font-bold tracking-tighter md:text-3xl"><LogoMark />boldside<span className="-ml-1 text-orange">.</span></span>;
}

export function BrandLoading({ compact = false }: { compact?: boolean }) {
  return (
    <div role="status" className={`flex flex-col items-center justify-center text-center ${compact ? "py-7" : "min-h-80 py-12"}`}>
      <LogoMark animated className={compact ? "h-20 w-20" : "h-32 w-32"} />
      <p className="mt-3 font-display text-xl font-semibold tracking-tight">Little ideas. Big possibility.</p>
      <span className="mt-2 text-sm text-muted">Loading good things…</span>
    </div>
  );
}

export function BrandIntro() {
  const [visible, setVisible] = useState(true);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) { setVisible(false); return; }
    const timer = window.setTimeout(() => setVisible(false), 3500);
    return () => window.clearTimeout(timer);
  }, [reduced]);
  return (
    <AnimatePresence>
      {visible && !reduced && (
        <motion.div className="brand-intro fixed inset-0 z-[100] grid place-items-center bg-cream" initial={false} {...introExit}>
          <div className="px-6 text-center">
            <LogoMark animated className="mx-auto h-36 w-36 sm:h-44 sm:w-44" />
            <p className="mt-3 font-display text-4xl font-bold tracking-tighter">boldside<span className="text-orange">.</span></p>
            <p className="mt-3 text-sm text-muted">Little ideas. Big possibility.</p>
            <button type="button" className="mt-8 rounded-pill border-2 border-ink bg-yellow px-5 py-2 text-xs font-semibold text-accent-ink" onClick={() => setVisible(false)}>Skip intro ↗</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
