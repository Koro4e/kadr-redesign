import type { ReactNode } from "react";

/**
 * Ambient — строгий монохромный «зал ожидания»: глубокий графит + один спокойный
 * источник холодного света сверху (как от киноэкрана). Никаких цветных кадров
 * и градиентных радуг: только нейтральные тона, плёночное зерно и мягкая виньетка.
 */
export function Ambient() {
  return (
    <div className="ambient" aria-hidden="true">
      <span className="ambient__beam" />
      <span className="ambient__grain" />
      <span className="ambient__vignette" />
    </div>
  );
}

/**
 * Glass — «жидкое стекло»: поверхность с бликом, внутренним светом и кромкой.
 * `tone`: thin | regular | thick.
 */
export function Glass({
  children,
  className = "",
  tone = "regular",
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  tone?: "thin" | "regular" | "thick";
  as?: "div" | "section" | "aside" | "form" | "ul";
}) {
  return <Tag className={`glass glass--${tone} ${className}`}>{children}</Tag>;
}
