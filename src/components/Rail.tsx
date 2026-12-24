"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

export function RailItem({
  size = "poster",
  children,
}: {
  size?: "poster" | "wide" | "rank";
  children: ReactNode;
}) {
  // Все постерные карточки — строго одной ширины (сетка не «пляшет»); топ — чуть крупнее.
  const w =
    size === "poster"
      ? "w-[clamp(138px,42vw,196px)] md:w-[clamp(150px,11.4vw,188px)]"
      : size === "wide"
        ? "w-[clamp(250px,78vw,380px)] md:w-[clamp(290px,23vw,372px)]"
        : "w-[212px]";
  return <div className={`shrink-0 snap-start ${w}`}>{children}</div>;
}

export default function Rail({
  title,
  kicker,
  href,
  hrefLabel = "Все",
  children,
  className = "",
}: {
  title: string;
  kicker?: string;
  href?: string;
  hrefLabel?: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [canL, setCanL] = useState(false);
  const [canR, setCanR] = useState(true);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanL(el.scrollLeft > 4);
    setCanR(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update]);

  const go = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.82, behavior: "smooth" });
  };

  const id = `rail-${title.replace(/\s+/g, "-")}`;

  return (
    <section aria-labelledby={id} className={`mt-14 ${className}`}>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          {kicker && <p className="kicker mb-2">{kicker}</p>}
          <h2 id={id} className="h-section truncate">
            {title}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {href && (
            <Link href={href} className="btn btn-ghost btn-sm">
              {hrefLabel} <ArrowRight size={15} />
            </Link>
          )}
          <button
            className="btn btn-soft btn-icon btn-sm hidden md:inline-flex disabled:opacity-35"
            onClick={() => go(-1)}
            disabled={!canL}
            aria-label={`${title}: назад`}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="btn btn-soft btn-icon btn-sm hidden md:inline-flex disabled:opacity-35"
            onClick={() => go(1)}
            disabled={!canR}
            aria-label={`${title}: вперёд`}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div
        ref={ref}
        onScroll={update}
        className={`no-scrollbar -mx-4 flex snap-x gap-[var(--gap)] overflow-x-auto scroll-px-4 px-4 pb-4 pt-2 md:-mx-8 md:scroll-px-8 md:px-8 ${canL && canR ? "edge-fade" : canR ? "edge-fade-r" : canL ? "edge-fade-l" : ""}`}
      >
        {children}
      </div>
    </section>
  );
}
