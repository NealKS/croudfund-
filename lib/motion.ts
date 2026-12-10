import type { Variants } from "framer-motion";

export const reveal: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};
export const headline: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};
export const word: Variants = {
  hidden: { y: 60, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { duration: 0.5 } },
};
export const buttonMotion = {
  whileHover: { scale: 1.025 },
  whileTap: { x: 4, y: 4, scale: 0.99 },
  transition: { duration: 0.15 },
};
export const cardMotion = {
  whileHover: { y: -6, rotate: -1, boxShadow: "var(--shadow-lift)" },
  transition: { duration: 0.2 },
};
export const rotateSticker = {
  animate: { rotate: 360 },
  transition: { duration: 20, repeat: Infinity, ease: "linear" as const },
  whileHover: {
    scale: 1.06,
    rotate: [0, -8, 8, 0],
    transition: { duration: 0.4 },
  },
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
