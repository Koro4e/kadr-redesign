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
      className="relative isolate -mt-1 min-h-[540px] overflow-hidden rounded-big border border-line bg-surface md:h-[min(72svh,720px)]"
    >
      <div key={t.id} className="anim-art absolute inset-0">
        <Art art={t.art} variant="wide" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent md:via-black/30" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/20" />

      <div key={`c${t.id}`} className="anim-up absolute inset-x-0 bottom-0 p-6 pb-24 md:max-w-[820px] md:p-12 md:pb-14">
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <span className="tag tag-on-art">{t.kind === "movie" ? "Фильм" : "Сериал"}</span>
          <span className="tag tag-on-art">{t.quality}</span>
          <span className="tag tag-on-art">{t.age}</span>
          {t.featured && p && <span className="tag border-accent bg-accent/90 text-accent-fg">Продолжить</span>}
        </div>
        <h1 className="display text-[clamp(38px,min(6vw,10.5svh),96px)] text-white">{t.name}</h1>
        <p className="mt-4 max-w-[560px] text-[clamp(15px,1.3vw,19px)] font-medium italic text-white/80">{t.tagline}</p>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px] font-semibold text-white/85">
          <span className="flex items-center gap-1.5">
            <Star size={15} className="fill-star text-star" /> {t.rating.toFixed(1)}
          </span>
          <span>{t.year}</span>
          <span>{t.kind === "series" ? `${t.seasons} сез. · ~${t.runtime} мин` : fmtRuntime(t.runtime)}</span>
          <span className="text-white/60">{t.genres.join(" · ")}</span>
        </div>

        <p className="mt-4 line-clamp-3 max-w-[620px] text-[15px] leading-relaxed text-white/75 max-md:hidden [@media(max-height:800px)]:hidden">{t.synopsis}</p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link href={watchHref} className="btn btn-primary h-[52px] px-7 text-[15.5px]">
            <Play size={18} className="fill-current" />
            {p && ratio(p) < 0.97
              ? `Продолжить · ${cur.episode ? `С${cur.episode.season}Е${cur.episode.number} · ` : ""}${fmtTime(p.position)}`
              : "Смотреть"}
          </Link>
          <Link href={`/title/${t.slug}`} className="btn btn-glass h-[52px]">
            <Info size={18} /> Подробнее
          </Link>
          <SaveButton title={t} className="h-[52px] w-[52px]" />
        </div>
        {p && ratio(p) < 0.97 && <ProgressBar value={ratio(p)} className="mt-5 max-w-[320px]" />}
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
                idx === i ? "border-accent opacity-100" : "border-white/10 opacity-55 hover:opacity-100"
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
