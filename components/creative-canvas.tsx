"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { canvasFloat, drawLine } from "@/lib/motion";

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 30 });
  const reduced = useReducedMotion();
  return reduced ? null : (
    <motion.div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-1 origin-left bg-ink" style={{ scaleX }} />
  );
}

export function CreativeCanvas() {
  const reduced = useReducedMotion();
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="mb-3 flex items-center justify-between text-xs font-medium text-muted">
        <span>THE POSSIBILITY STUDIO</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-pill bg-orange" /> Open for ideas</span>
      </div>
      <div className="relative overflow-hidden rounded-card border-2 border-ink bg-cream shadow-hard">
        <div className="flex items-center justify-between border-b-2 border-ink px-4 py-3">
          <div className="flex gap-1.5" aria-hidden="true">
            {["bg-pink", "bg-yellow", "bg-orange"].map(color => <span key={color} className={`h-2.5 w-2.5 rounded-pill border border-ink ${color}`} />)}
          </div>
          <span className="text-xs font-medium">a little work in possibility</span>
          <span aria-hidden="true">↗</span>
        </div>
        <svg viewBox="0 0 460 405" role="img" aria-label="A smiling maker surrounded by colorful shapes, drawing tools, and connected ideas" className="w-full">
          <defs>
            <pattern id="studio-dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="var(--color-muted)" /></pattern>
          </defs>
          <path d="M0 280H120V405H0Z M330 0H460V116H330Z" fill="url(#studio-dots)" />
          <path d="M30 60H145V98H30Z" fill="var(--color-yellow)" />
          <g stroke="var(--color-ink)" strokeWidth="1" opacity=".65">
            <path d="M40 42V120M60 42V120M80 42V120M100 42V120M20 62H125M20 82H125M20 102H125" />
          </g>
          <motion.g {...(!reduced ? canvasFloat() : {})}>
            <path d="M260 120L340 28L415 120Z" fill="var(--color-periwinkle)" />
            <path d="M300 42H380V122H300Z" fill="var(--color-orange)" stroke="var(--color-ink)" strokeWidth="2" />
            {[[300,42],[380,42],[300,122],[380,122]].map(([x,y]) => <rect key={`${x}-${y}`} x={x-4} y={y-4} width="8" height="8" fill="var(--color-cream)" stroke="var(--color-ink)" strokeWidth="2" />)}
          </motion.g>
          <motion.path {...(!reduced ? drawLine : {})} d="M55 180C125 175 100 120 181 130M290 280C350 240 400 295 400 230" fill="none" stroke="var(--color-ink)" strokeWidth="2" strokeDasharray="5 6" />
          <g stroke="var(--color-ink)" strokeWidth="2.5" fill="var(--color-cream)">
            <circle cx="230" cy="207" r="75" />
            <path d="M175 254Q180 226 209 230H251Q279 228 286 254" fill="var(--color-teal)" />
            <path d="M216 216V235Q229 249 244 235V216" />
            <path d="M195 184Q190 151 227 151Q267 149 268 185L263 211Q251 234 232 234Q210 234 198 212Z" />
            <path d="M193 191Q181 154 208 147Q227 124 250 146Q281 144 269 192L254 174Q235 184 216 164L202 190Z" fill="var(--color-ink)" />
            <path d="M214 209Q230 224 247 208" fill="none" strokeLinecap="round" />
            <circle cx="214" cy="195" r="2" fill="var(--color-ink)" />
            <circle cx="246" cy="195" r="2" fill="var(--color-ink)" />
            <path d="M230 195L226 205H232" fill="none" strokeLinecap="round" />
          </g>
          <motion.g {...(!reduced ? canvasFloat(0.8) : {})}>
            <path d="M55 150L77 177L68 203H42L34 177Z" fill="var(--color-cream)" stroke="var(--color-ink)" strokeWidth="3" />
            <path d="M55 151V178M39 204H71V216H39Z" fill="var(--color-yellow)" stroke="var(--color-ink)" strokeWidth="3" />
            <circle cx="55" cy="181" r="5" fill="var(--color-cream)" stroke="var(--color-ink)" strokeWidth="2" />
            <path d="M370 183L398 201L385 204L379 218Z" fill="var(--color-ink)" stroke="var(--color-cream)" strokeWidth="2" />
          </motion.g>
          <motion.g {...(!reduced ? canvasFloat(1.6) : {})}>
            <path d="M90 327H220V374H90Z" fill="var(--color-teal)" />
            <path d="M155 349L195 279L235 349Z" fill="none" stroke="var(--color-ink)" strokeWidth="3" />
            <path d="M351 312A35 35 0 0 0 351 382Z" fill="var(--color-pink)" />
            <path d="M350 288V321M333 305H367" stroke="var(--color-ink)" strokeWidth="2" />
            <path d="M60 272V294M49 283H71" stroke="var(--color-pink)" strokeWidth="6" />
          </motion.g>
          <path d="M241 363H303M241 358V368M303 358V368" stroke="var(--color-ink)" strokeWidth="2" />
          <circle cx="272" cy="363" r="5" fill="var(--color-cream)" stroke="var(--color-ink)" strokeWidth="2" />
        </svg>
        <div className="flex items-center justify-between gap-4 border-t-2 border-ink bg-yellow px-5 py-4 text-accent-ink">
          <div><p className="text-lg font-semibold">Your idea belongs here.</p><p className="text-xs">A blank canvas. A community behind you.</p></div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill border-2 border-accent-ink text-3xl" aria-hidden="true">+</span>
        </div>
      </div>
    </div>
  );
}
