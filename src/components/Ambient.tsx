import type { ReactNode } from "react";

/**
 * Ambient — спокойный «фотографический» фон вместо плоского чёрного.
 * Никаких градиентов: три реальных кадра из TMDB лежат в глубоком расфокусе,
 * как свет из соседнего зала. Скорость дрейфа минимальна, слой только декоративный.
 */
export function Ambient({ backdrops = [] }: { backdrops?: string[] }) {
  const [a, b, c] = [backdrops[0], backdrops[1], backdrops[2]];
  return (
    <div className="ambient" aria-hidden="true">
      {a && <span className="ambient__frame ambient__frame--a" style={{ backgroundImage: `url(${a})` }} />}
      {b && <span className="ambient__frame ambient__frame--b" style={{ backgroundImage: `url(${b})` }} />}
      {c && <span className="ambient__frame ambient__frame--c" style={{ backgroundImage: `url(${c})` }} />}
      <span className="ambient__veil" />
      <span className="ambient__grain" />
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
