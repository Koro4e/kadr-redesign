"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Art from "./Art";
import { ProgressBar, SaveButton, ratio } from "./Cards";
import { fmtRuntime, fmtTime } from "@/lib/format";
import type { EpisodeDTO, ProgressDTO, TitleDTO } from "@/lib/types";

export type HeroItem = {
  title: TitleDTO;
  progress: ProgressDTO | null;
  episode: EpisodeDTO | null;
};

/**
 * HeroShell — интерактивная часть героя на Motion:
 * плавная смена слайдов (fade + scale), автопрокрутка раз в 9 секунд,
 * пауза при наведении/фокусе, уважение prefers-reduced-motion.
 * Разметка повторяет прежний серверный Hero.
 */
export function HeroShell({ items }: { items: HeroItem[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const n = items.length;

  useEffect(() => {
    if (paused || reduce || n < 2) return;
    const id = window.setInterval(() => setI((x) => (x + 1) % n), 9000);
    return () => window.clearInterval(id);
  }, [paused, reduce, n]);

  if (n === 0) return null;
  const cur = items[i];
  const t = cur.title;
  const p = cur.progress;
  const watchHref = `/watch/${t.slug}${p?.episodeId ? `?ep=${p.episodeId}` : ""}`;
  const step = (d: number) => setI((x) => (x + d + n) % n);

  return (
    <section
      aria-roledescription="карусель"
      aria-label="Рекомендуем"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      className="hero relative isolate -mt-1 min-h-[520px] overflow-hidden rounded-big border border-line bg-surface md:h-[min(70svh,700px)]"
    >
      <AnimatePresence mode="sync" initial={false}>
        <motion.div
          key={t.id}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={reduce ? { duration: 0 } : { duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <Art art={t.art} variant="wide" />
        </motion.div>
      </AnimatePresence>

      <div className="absolute inset-0 bg-gradient-to-r from-black/88 via-black/50 to-transparent md:via-black/25" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/25" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />

      <AnimatePresence mode="wait">
        <motion.div
          key={`c${t.id}`}
          className="absolute inset-x-0 bottom-0 p-6 pb-24 md:max-w-[860px] md:p-14 md:pb-16"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
          transition={{ duration: reduce ? 0 : 0.5, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <p className="mb-3 flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-white/60">
            <span className="h-px w-7 bg-white/60" />
            {t.kind === "movie" ? "Фильм" : "Сериал"} · {t.quality}
          </p>
          <h1 className="display text-[clamp(40px,min(5.4vw,9.5svh),84px)] text-white">{t.name}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12px] font-medium uppercase tracking-[0.16em] text-white/75">
            <span>★ {t.rating.toFixed(1)}</span>
            <span className="text-white/35">/</span>
            <span>{t.year}</span>
            <span className="text-white/35">/</span>
            <span>{t.kind === "series" ? `${t.seasons} ${t.seasons === 1 ? "сезон" : "сез."}` : fmtRuntime(t.runtime)}</span>
            {t.genres.length > 0 && (
              <>
                <span className="text-white/35">/</span>
                <span className="normal-case tracking-[0.06em] text-white/70">{t.genres.slice(0, 3).join(" · ")}</span>
              </>
            )}
          </p>
          {t.synopsis && (
            <p className="mt-4 line-clamp-2 max-w-[560px] text-[15px] leading-relaxed text-white/70 max-md:hidden">{t.synopsis}</p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href={watchHref} className="hero-play">
              ▶ {p && ratio(p) < 0.97 ? "Продолжить" : "Смотреть"}
            </Link>
            <Link href={`/title/${t.slug}`} className="hero-more">
              Подробнее
            </Link>
            <SaveButton title={t} className="hero-save" />
          </div>
          {p && ratio(p) < 0.97 && (
            <div className="mt-5 max-w-[280px]">
              <ProgressBar value={ratio(p)} />
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-white/55">
                {cur.episode ? `С${cur.episode.season} · Е${cur.episode.number} · ` : ""}
                {fmtTime(p.position)} из {fmtTime(p.duration)}
              </p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 p-6 md:inset-x-auto md:bottom-10 md:right-10 md:flex-col md:items-end md:gap-5 md:p-0">
        <div className="hidden gap-3 2xl:flex" role="tablist" aria-label="Выбор тайтла">
          {items.map((it, idx) => (
            <button
              key={it.title.id}
              role="tab"
              aria-selected={idx === i}
              aria-label={it.title.name}
              onClick={() => setI(idx)}
              className={`group relative h-[66px] w-[118px] overflow-hidden rounded-ctl border-2 transition-all duration-300 ${
                idx === i ? "border-white/85 opacity-100" : "border-white/10 opacity-55 hover:opacity-100"
              }`}
            >
              <Art art={it.title.art} variant="wide" />
              <span className="absolute inset-0 bg-black/20" />
              <span className="absolute bottom-1 left-2 right-2 truncate text-left text-[10.5px] font-extrabold text-white">
                {it.title.name}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[12px] tracking-widest text-white/70" aria-live="polite">
            {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </span>
          <button className="btn btn-glass btn-icon btn-sm" onClick={() => step(-1)} aria-label="Предыдущий">
            <ChevronLeft size={18} />
          </button>
          <button className="btn btn-glass btn-icon btn-sm" onClick={() => step(1)} aria-label="Следующий">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* индикатор автопрокрутки: тонкая полоса внизу героя */}
      {!reduce && n > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
          <motion.div
            key={`${i}-${paused}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: paused ? 0 : 1 }}
            transition={{ duration: paused ? 0.2 : 9, ease: "linear" }}
            style={{ transformOrigin: "left center" }}
            className="h-full w-full bg-white/55"
          />
        </div>
      )}
    </section>
  );
}

/** Серверный Hero — тонкая обёртка, чтобы страницы могли остаться server components. */
export default function Hero({ items }: { items: HeroItem[] }) {
  return <HeroShell items={items} />;
}

export type { ReactNode };
