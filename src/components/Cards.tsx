"use client";

import Link from "next/link";
import { Bookmark, BookmarkCheck, Play, Star, X } from "lucide-react";
import Art from "./Art";
import { useApp } from "./AppProvider";
import { fmtRuntime, fmtTime } from "@/lib/format";
import type { EpisodeDTO, ProgressDTO, TitleDTO } from "@/lib/types";

export function ratio(p?: ProgressDTO | null): number {
  if (!p || !p.duration) return 0;
  return Math.min(1, p.position / p.duration);
}

export function ProgressBar({ value, className = "" }: { value: number; className?: string }) {
  return (
    <div
      role="progressbar"
      aria-label="Просмотрено"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      className={`h-[4px] w-full overflow-hidden rounded-full bg-white/25 ${className}`}
    >
      <div className="h-full rounded-full bg-accent" style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

export function SaveButton({ title, className = "" }: { title: TitleDTO; className?: string }) {
  const { saved, toggleSaved } = useApp();
  const on = saved.has(title.id);
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSaved(title.id);
      }}
      aria-pressed={on}
      aria-label={on ? `Убрать «${title.name}» из медиатеки` : `Сохранить «${title.name}» в медиатеку`}
      className={`grid h-10 w-10 place-items-center rounded-ctl border border-white/20 bg-black/55 text-white backdrop-blur-md transition hover:bg-black/75 ${
        on ? "text-accent" : ""
      } ${className}`}
    >
      {on ? <BookmarkCheck size={18} className="text-accent" /> : <Bookmark size={18} />}
    </button>
  );
}

function PlayBadge() {
  return (
    <span className="pointer-events-none absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
      <span className="grid h-14 w-14 scale-90 place-items-center rounded-full bg-white text-black shadow-xl transition-transform duration-200 group-hover:scale-100">
        <Play size={22} className="ml-0.5 fill-current" />
      </span>
    </span>
  );
}

export function PosterCard({
  title,
  progress,
  badge,
  className = "",
}: {
  title: TitleDTO;
  progress?: ProgressDTO | null;
  badge?: string;
  className?: string;
}) {
  const p = ratio(progress);
  return (
    <div className={`group relative ${className}`}>
      <Link href={`/title/${title.slug}`} className="block rounded-card" aria-label={`${title.name}, ${title.year}`}>
        <div className="relative aspect-[2/3] overflow-hidden rounded-card border border-line bg-surface transition duration-300 ease-[var(--ease)] group-hover:-translate-y-1 group-hover:scale-[1.04] group-hover:border-white/25 group-hover:shadow-[var(--shadow)] group-focus-within:scale-[1.04] group-focus-within:border-white/25">
          <Art art={title.art} variant="poster" />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
          <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-[calc(var(--r)*0.4)] bg-black/55 px-2 py-1 text-[11.5px] font-semibold text-white backdrop-blur-md">
            <Star size={11} className="fill-white/80 text-white/80" />
            {title.rating.toFixed(1)}
          </span>
          {badge && (
            <span className="absolute bottom-2.5 left-2.5 rounded-[calc(var(--r)*0.35)] border border-white/25 bg-black/55 px-2 py-[3px] font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-white backdrop-blur-md">
              {badge}
            </span>
          )}
          <PlayBadge />
          {p > 0 && p < 0.97 && <ProgressBar value={p} className="absolute inset-x-0 bottom-0 rounded-none" />}
        </div>
        <div className="mt-3 px-0.5">
          <h3 className="truncate text-[15px] font-bold tracking-tight text-fg">{title.name}</h3>
          <p className="mt-0.5 truncate text-[12.5px] text-fg3">
            {title.year} · {title.genres[0]}
            {title.kind === "series" ? ` · ${title.seasons} сез.` : ""}
          </p>
        </div>
      </Link>
      <SaveButton
        title={title}
        className="absolute right-2.5 top-2.5 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100"
      />
    </div>
  );
}

export function WideCard({
  title,
  progress,
  episode,
  onRemove,
}: {
  title: TitleDTO;
  progress: ProgressDTO;
  episode?: EpisodeDTO | null;
  onRemove?: () => void;
}) {
  const p = ratio(progress);
  const left = Math.max(0, progress.duration - progress.position);
  const href = `/watch/${title.slug}${progress.episodeId ? `?ep=${progress.episodeId}` : ""}`;
  return (
    <div className="group relative">
      <Link href={href} className="block rounded-card" aria-label={`Продолжить: ${title.name}`}>
        <div className="relative aspect-video overflow-hidden rounded-card border border-line bg-surface transition duration-300 ease-[var(--ease)] group-hover:-translate-y-1 group-hover:scale-[1.04] group-hover:border-white/25 group-hover:shadow-[var(--shadow)] group-focus-within:scale-[1.04]">
          <Art art={title.art} variant="wide" shift={episode ? episode.number : 0} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
          <PlayBadge />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/75">
              {episode ? `${title.kind === "series" ? "Сериал" : "Фильм"} · С${episode.season} · Е${episode.number}` : "Фильм"} · осталось {fmtRuntime(Math.max(1, Math.round(left / 60)))}
            </p>
            <h3 className="mt-1 truncate text-[17px] font-bold tracking-tight text-white">{title.name}</h3>
            <p className="truncate text-[12.5px] text-white/70">
              {episode ? episode.name : `${fmtTime(progress.position)} из ${fmtTime(progress.duration)}`}
            </p>
          </div>
          <ProgressBar value={p} className="absolute inset-x-0 bottom-0 rounded-none" />
        </div>
      </Link>
      {onRemove && (
        <button
          onClick={onRemove}
          aria-label={`Убрать «${title.name}» из «Продолжить просмотр»`}
          className="absolute right-2.5 top-2.5 grid h-10 w-10 place-items-center rounded-ctl border border-white/20 bg-black/55 text-white opacity-0 backdrop-blur-md transition hover:bg-black/80 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
        >
          <X size={17} />
        </button>
      )}
    </div>
  );
}

export function RankCard({ title, rank }: { title: TitleDTO; rank: number }) {
  return (
    <Link
      href={`/title/${title.slug}`}
      className="group flex items-end rounded-card"
      aria-label={`№${rank}: ${title.name}`}
    >
      <span className="numeral -mr-5 mb-1 select-none text-[clamp(96px,9vw,150px)]" aria-hidden="true">
        {rank}
      </span>
      <span className="relative block aspect-[2/3] w-[clamp(118px,10vw,160px)] shrink-0 overflow-hidden rounded-card border border-line transition duration-300 ease-[var(--ease)] group-hover:-translate-y-1 group-hover:scale-[1.04] group-hover:border-white/25 group-hover:shadow-[var(--shadow)]">
        <Art art={title.art} variant="poster" />
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2.5 pt-8">
          <span className="line-clamp-2 text-[12.5px] font-extrabold leading-tight tracking-tight text-white">{title.name}</span>
        </span>
      </span>
    </Link>
  );
}
