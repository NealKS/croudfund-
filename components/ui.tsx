"use client";

import Link from "next/link";
import { motion, useInView, useReducedMotion, animate } from "framer-motion";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type InputHTMLAttributes,
} from "react";
import {
  buttonMotion,
  cardMotion,
  reveal,
  rotateSticker,
  floatingPill,
  stepTransition,
} from "@/lib/motion";

export function Button({
  children,
  href,
  onClick,
  type = "button",
  variant = "yellow",
  className = "",
  disabled = false,
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "yellow" | "cream" | "ink";
  className?: string;
  disabled?: boolean;
}) {
  const reduced = useReducedMotion();
  const style = `inline-flex min-h-12 items-center justify-center gap-3 rounded-pill border-[3px] border-ink px-6 py-3 text-sm font-extrabold uppercase tracking-wide shadow-hard ${variant === "ink" ? "bg-ink text-cream" : variant === "cream" ? "bg-cream text-ink" : "bg-yellow text-accent-ink"} ${className}`;
  return (
    <motion.span
      className="pressable inline-flex"
      {...(!reduced ? buttonMotion : {})}
    >
      {href ? (
        <Link href={href} className={style}>
          {children}
          <span aria-hidden="true">✦</span>
        </Link>
      ) : (
        <button
          type={type}
          onClick={onClick}
          disabled={disabled}
          className={style}
        >
          {children}
          <span aria-hidden="true">✦</span>
        </button>
      )}
    </motion.span>
  );
}
export function Card({
  children,
  className = "",
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      {...(hover && !reduced ? cardMotion : {})}
      className={`rounded-card border-[3px] border-ink bg-cream shadow-hard ${className}`}
    >
      {children}
    </motion.div>
  );
}
export function Reveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      variants={reduced ? undefined : reveal}
      initial={reduced ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
export function Sticker({
  className = "",
  text = "SMALL BACKERS. BIG POSSIBILITIES.",
  center = "☺",
}: {
  className?: string;
  text?: string;
  center?: string;
}) {
  const reduced = useReducedMotion();
  const id = useId().replaceAll(":", "");
  return (
    <motion.div
      className={`${className.includes("absolute") ? "" : "relative"} h-32 w-32 shrink-0 ${className}`}
      {...(!reduced ? rotateSticker : {})}
      aria-label={text}
    >
      <svg
        viewBox="0 0 140 140"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <circle
          cx="70"
          cy="70"
          r="66"
          fill="currentColor"
          stroke="var(--color-accent-ink)"
          strokeWidth="3"
        />
        <defs>
          <path
            id={id}
            d="M70,70 m-48,0 a48,48 0 1,1 96,0 a48,48 0 1,1 -96,0"
          />
        </defs>
        <text
          fill="var(--color-accent-ink)"
          fontSize="10.5"
          fontWeight="800"
          letterSpacing="2.3"
        >
          <textPath href={`#${id}`} textLength="296">
            {text} ✦{" "}
          </textPath>
        </text>
        <text
          x="70"
          y="91"
          textAnchor="middle"
          fontSize="66"
          fill="var(--color-accent-ink)"
          fontFamily="var(--font-body)"
        >
          {center}
        </text>
      </svg>
    </motion.div>
  );
}
export function Pill({
  children,
  tone = "yellow",
  tilted = false,
  className = "",
}: {
  children: ReactNode;
  tone?: string;
  tilted?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const tones: Record<string, string> = {
    yellow: "bg-yellow text-accent-ink",
    teal: "bg-teal text-accent-ink",
    pink: "bg-pink text-accent-ink",
    periwinkle: "bg-periwinkle text-accent-ink",
    cream: "bg-cream text-ink",
    orange: "bg-orange text-accent-ink",
  };
  return (
    <motion.span
      {...(tilted && !reduced ? floatingPill : {})}
      style={tilted ? { rotate: -8 } : undefined}
      className={`inline-flex items-center gap-2 rounded-pill border-[2px] border-ink px-3 py-1 text-xs font-extrabold uppercase tracking-wide ${tones[tone] || tones.yellow} ${className}`}
    >
      {children}
    </motion.span>
  );
}
export function Input({
  label,
  error,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const id = useId();
  return (
    <label htmlFor={id} className="grid gap-2 text-sm font-bold">
      {label}
      <input
        id={id}
        {...props}
        className={`field font-normal ${props.className || ""}`}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <span id={`${id}-error`} className="text-danger">
          {error}
        </span>
      )}
    </label>
  );
}
export function ProgressBar({
  value,
  label = "Funding progress",
}: {
  value: number;
  label?: string;
}) {
  const reduced = useReducedMotion();
  const capped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(capped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-4 overflow-hidden rounded-pill border-[2px] border-ink bg-paper"
    >
      <motion.div
        className="h-full border-r-2 border-ink bg-yellow"
        initial={{ width: reduced ? `${capped}%` : 0 }}
        whileInView={{ width: `${capped}%` }}
        viewport={{ once: true }}
        transition={{ duration: reduced ? 0 : 0.5 }}
      />
    </div>
  );
}
export function Marquee() {
  const text =
    "GOOD IDEAS DESERVE A SHOT.  ✦  PEOPLE POWERED.  ✦  MAKE SOMETHING MATTER.  ✦  ";
  return (
    <div
      className="overflow-hidden border-y-[3px] border-ink bg-orange py-5"
      aria-label="Good ideas deserve a shot. People powered. Make something matter."
    >
      <div
        aria-hidden="true"
        className="marquee-track flex w-max font-display text-xl tracking-tight md:text-2xl"
      >
        {[0, 1].map((i) => (
          <span key={i} className="whitespace-pre">
            {text.repeat(2)}
          </span>
        ))}
      </div>
    </div>
  );
}
export function Stat({
  value,
  label,
  prefix = "",
  suffix = "",
}: {
  value: number;
  label: string;
  prefix?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduced) {
      setCount(value);
      return;
    }
    const control = animate(0, value, {
      duration: 0.5,
      onUpdate: (n) => setCount(n),
    });
    return () => control.stop();
  }, [inView, reduced, value]);
  return (
    <div ref={ref}>
      <p className="display text-4xl md:text-5xl">
        {prefix}
        {Number.isInteger(value)
          ? Math.round(count).toLocaleString()
          : count.toFixed(1)}
        {suffix}
      </p>
      <p className="mt-3 text-sm font-semibold">{label}</p>
    </div>
  );
}
export function Stepper({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) {
  return (
    <ol className="flex justify-between gap-2">
      {steps.map((step, i) => (
        <li
          key={step}
          aria-current={i === current ? "step" : undefined}
          className="flex flex-1 flex-col items-center gap-2 text-center"
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-pill border-[3px] border-ink font-extrabold ${i <= current ? "bg-yellow text-accent-ink" : "bg-paper text-ink"}`}
          >
            {i < current ? "✓" : i + 1}
          </span>
          <span
            className={`text-xs sm:text-sm ${i === current ? "font-extrabold" : ""}`}
          >
            {step}
          </span>
        </li>
      ))}
    </ol>
  );
}
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = dialog.current;
    if (open) {
      el?.showModal();
      const old = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        el?.close();
        document.body.style.overflow = old;
      };
    }
    el?.close();
  }, [open]);
  useEffect(() => {
    if (open)
      dialog.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [open, title]);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100%-36px)] max-w-lg rounded-card border-[3px] border-ink bg-cream p-7 text-ink shadow-hard backdrop:bg-overlay"
    >
      <div className="mb-6 flex items-start justify-between gap-4">
        <h2 id={titleId} className="display text-3xl">
          {title}
        </h2>
        <button
          aria-label="Close dialog"
          onClick={onClose}
          className="text-2xl"
        >
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function StepPanel({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div {...(!reduced ? stepTransition : {})}>{children}</motion.div>
  );
}
