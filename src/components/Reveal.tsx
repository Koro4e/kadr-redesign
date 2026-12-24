"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

/**
 * Reveal — появление секции при скролле через Motion (бывш. Framer Motion).
 * Уважает системную настройку prefers-reduced-motion и настройку приложения (data-motion).
 * Дорогое не делает: только opacity + translateY, один раз (viewport once).
 */
export function Reveal({
  children,
  delay = 0,
  y = 18,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.62, delay, ease: [0.2, 0.7, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Stagger — контейнер с каскадным появлением детей (полки, карточки, списки).
 * Дети должны быть motion.* элементами с variants.
 */
export const staggerParent = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.05 } },
};
export const staggerChild = {
  hidden: { opacity: 0, y: 22, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.55, ease: [0.2, 0.7, 0.2, 1] as const },
  },
};

export function Stagger({
  children,
  className = "",
  amount = 0.12,
}: {
  children: ReactNode;
  className?: string;
  amount?: number;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      variants={staggerParent}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
    >
      {children}
    </motion.div>
  );
}

/** Motion-обёртка для карточки внутри Stagger. */
export function StaggerItem({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={`shrink-0 snap-start ${className}`}>{children}</div>;
  return (
    <motion.div variants={staggerChild} className={`shrink-0 snap-start ${className}`}>
      {children}
    </motion.div>
  );
}
