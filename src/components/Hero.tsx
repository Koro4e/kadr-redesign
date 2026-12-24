"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Info, Play, Star } from "lucide-react";
import Art from "./Art";
import { ProgressBar, SaveButton, ratio } from "./Cards";
import { fmtRuntime, fmtTime } from "@/lib/format";
import type { EpisodeDTO, ProgressDTO, TitleDTO } from "@/lib/types";

export type HeroItem = {
  title: TitleDTO;
  progress: ProgressDTO | null;
  episode: EpisodeDTO | null;
};

export default function Hero({ items }: { items: HeroItem[] }) {
  const [i, setI] = useState(0);
  const n = items.length;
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
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      className="hero relative isolate -mt-1 min-h-[520px] overflow-hidden rounded-big border border-line bg-surface md:h-[min(70svh,700px)]"
    >
      <div key={t.id} className="anim-art absolute inset-0">
        <Art art={t.art} variant="wide" />
      </div>
      {/* Плотный левый скрим: текст читается на любом кадре */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/88 via-black/50 to-transparent md:via-black/25" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/25" />
      {/* Тонкая верхняя кромка-блик */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />

      <div key={`c${t.id}`} className="anim-up absolute inset-x-0 bottom-0 p-6 pb-24 md:max-w-[860px] md:p-14 md:pb-16">
        <p className="mb-3 flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-white/60">
          <span className="h-px w-7 bg-white/60" />
          {t.kind === "movie" ? "Фильм" : "Сериал"} · {t.quality}
        </p>
        <h1 className="display text-[clamp(40px,min(5.4vw,9.5svh),84px)] text-white">{t.name}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12px] font-medium uppercase tracking-[0.16em] text-white/75">
          <span className="flex items-center gap-1.5">
            <Star size={13} className="fill-white/80 text-white/80" /> {t.rating.toFixed(1)}
          </span>
          <span className="text-white/35">/</span>
          <span>{t.year}</span>
          <span className="text-white/35">/</span>
          <span>
            {t.kind === "series"
              ? `${t.seasons} ${t.seasons === 1 ? "сезон" : "сез."}`
              : fmtRuntime(t.runtime)}
          </span>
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
            <Play size={20} className="fill-current" />
            {p && ratio(p) < 0.97 ? "Продолжить" : "Смотреть"}
          </Link>
          <Link href={`/title/${t.slug}`} className="hero-more">
            <Info size={18} /> Подробнее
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
      </div>

      {/* Переключатель */}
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
    </section>
  );
}
