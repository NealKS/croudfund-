import type { Variants } from "framer-motion";

export const reveal: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};
export const headline: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};
export const word: Variants = {
  hidden: { y: 36, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { duration: 0.5 } },
};
export const buttonMotion = {
  whileHover: { scale: 1.02 },
  whileTap: { x: 1, y: 4, scale: 0.99 },
  transition: { duration: 0.15 },
};
export const cardMotion = {
  whileHover: { y: -5, rotate: -0.4, boxShadow: "var(--shadow-lift)" },
  transition: { duration: 0.2 },
};
export const floatingPill = {
  animate: { y: [0, -4, 0] },
  transition: { duration: 3, repeat: Infinity, ease: "easeInOut" as const },
};
export const pageTransition = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.2 },
};
export const stepTransition = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
  transition: { duration: 0.2 },
};
export const successPop = {
  initial: { scale: 0.5, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  transition: { type: "spring" as const, duration: 0.4 },
};
export const confetti = (index: number) => ({
  initial: { x: 0, y: 0, opacity: 1, rotate: 0 },
  animate: {
    x: Math.cos(index * 2.4) * 140,
    y: Math.sin(index * 2.4) * 110 - 30,
    opacity: 0,
    rotate: 180 + index * 30,
  },
  transition: { duration: 0.5, delay: 0.05 },
});

export const canvasFloat = (delay = 0) => ({
  animate: { y: [0, -9, 0], rotate: [0, 2, 0] },
  transition: { duration: 5, delay, repeat: Infinity, ease: "easeInOut" as const },
});
export const drawLine = {
  initial: { pathLength: 0 },
  whileInView: { pathLength: 1 },
  viewport: { once: true },
  transition: { duration: 0.5, delay: 0.2 },
};

export const menuMotion = {
  initial: { opacity: 0, height: 0, y: -8 },
  animate: { opacity: 1, height: "auto", y: 0 },
  exit: { opacity: 0, height: 0, y: -8 },
  transition: { duration: 0.2 },
};

export const brandDraw = (delay: number) => ({
  initial: { pathLength: 0, opacity: 0 },
  animate: { pathLength: [0, 1, 1], opacity: [0, 1, 1] },
  transition: { duration: 1.3, delay, times: [0, 0.7, 1], repeat: Infinity, repeatDelay: 0.7, ease: "easeInOut" as const },
});
export const brandOrbit = {
  animate: { x: [0, -8, 0], y: [0, 8, 0], scale: [0.5, 1, 0.5] },
  transition: { duration: 1.5, repeat: Infinity, ease: "easeInOut" as const },
};
export const introExit = {
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.2 },
};
