import type { ReactNode } from "react";

/**
 * Ambient — живой цветной фон вместо плоского чёрного.
 * Три слоя: медленно дрейфующие аврора-пятна (чистый transform, без пересчёта градиентов),
 * сетка-подложка «плёнки» и шумовая вуаль. Всё декоративное (aria-hidden), не мешает контенту.
 * При reduced-motion анимация отключается через CSS.
 */
export function Ambient() {
  return (
    <div className="ambient" aria-hidden="true">
      <div className="ambient__glow ambient__glow--a" />
      <div className="ambient__glow ambient__glow--b" />
      <div className="ambient__glow ambient__glow--c" />
      <div className="ambient__grid" />
      <div className="ambient__noise" />
    </div>
  );
}

/**
 * Glass — «жидкое стекло»: многослойная поверхность с бликом, внутренним светом и кромкой.
 * Пропс `tone` управляет насыщенностью; `interactive` добавляет реакцию на наведение.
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
