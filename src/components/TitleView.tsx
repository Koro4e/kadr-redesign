"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Bookmark, BookmarkCheck, Check, ChevronDown, ChevronLeft, Clock, HardDrive, Play, RotateCcw, Star } from "lucide-react";
import Art from "./Art";
import { useApp } from "./AppProvider";
import { PosterCard, ProgressBar, ratio } from "./Cards";
import Rail, { RailItem } from "./Rail";
import SourceSheet from "./SourceSheet";
import { diffDays, fmtDate, fmtRuntime, fmtTime } from "@/lib/format";
import type { EpisodeDTO, ProgressDTO, SourceDTO, TitleDTO } from "@/lib/types";
import { ParallaxArt } from "./TitleVeil";

export default function TitleView({
  title,
  episodes,
  progress,
  sources,
  similar,
}: {
  title: TitleDTO;
  episodes: EpisodeDTO[];
  progress: ProgressDTO[];
  sources: SourceDTO[];
  similar: TitleDTO[];
}) {
  const { saved, toggleSaved } = useApp();
  const [sheet, setSheet] = useState(false);
  const [open, setOpen] = useState(false);
  const isSeries = title.kind === "series";
  const isSaved = saved.has(title.id);

  const progByEp = useMemo(() => new Map(progress.map((p) => [p.episodeId, p])), [progress]);
  const released = (e: EpisodeDTO) => diffDays(e.airDate) <= 0;

  // Что сейчас смотреть: продолжить / следующая серия / сначала
  const { current, resume } = useMemo(() => {
    if (!isSeries) {
      const p = progress[0] ?? null;
      return { current: null as EpisodeDTO | null, resume: p && ratio(p) < 0.95 ? p : null };
    }
    const last = progress[0];
    if (last) {
      const idx = episodes.findIndex((e) => e.id === last.episodeId);
      if (idx >= 0) {
        if (ratio(last) < 0.95) return { current: episodes[idx], resume: last };
        const next = episodes[idx + 1];
        if (next && released(next)) return { current: next, resume: null };
      }
    }
    return { current: episodes.find(released) ?? episodes[0] ?? null, resume: null };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episodes, progress, isSeries]);

  const seasons = useMemo(() => [...new Set(episodes.map((e) => e.season))], [episodes]);
  const [season, setSeason] = useState<number>(current?.season ?? seasons[seasons.length - 1] ?? 1);
  const seasonEps = episodes.filter((e) => e.season === season);

  const done = !isSeries && progress[0] && ratio(progress[0]) >= 0.95;
  const watchQuery = current ? `?ep=${current.id}` : "";
  const label = resume
    ? `Продолжить${current ? ` · С${current.season}Е${current.number}` : ""} · ${fmtTime(resume.position)}`
    : done
      ? "Смотреть снова"
      : current
        ? `Смотреть · С${current.season}Е${current.number}`
        : "Смотреть";
  const playHref = `/watch/${title.slug}${watchQuery}${done ? (watchQuery ? "&" : "?") + "start=0" : ""}`;
  const okSource = sources.find((s) => s.enabled && s.status === "ok");
  const long = title.synopsis.length > 200;

  return (
    <div className="pt-1">
      {/* Досье */}
      <section className="relative isolate overflow-hidden rounded-big border border-line bg-surface">
        <ParallaxArt>
          <div className="anim-art absolute inset-0">
            <Art art={title.art} variant="wide" />
          </div>
        </ParallaxArt>
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-black/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />

        <div className="relative p-5 md:p-10">
          <Link href={isSeries ? "/series" : "/movies"} className="btn btn-glass btn-sm">
            <ChevronLeft size={16} /> {isSeries ? "Сериалы" : "Фильмы"}
          </Link>

          <div className="mt-8 flex flex-col gap-8 md:mt-14 md:flex-row md:items-end md:gap-12">
            <div className="anim-up relative hidden aspect-[2/3] w-[220px] shrink-0 overflow-hidden rounded-card border border-white/15 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] md:block lg:w-[260px]">
              <Art art={title.art} variant="poster" />
            </div>

            <div className="anim-up min-w-0 flex-1 text-white" style={{ animationDelay: "60ms" }}>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="tag tag-on-art">{isSeries ? "Сериал" : "Фильм"}</span>
                <span className="tag tag-on-art">{title.quality}</span>
                <span className="tag tag-on-art">{title.age}</span>
                {title.genres.map((g) => (
                  <Link key={g} href={`${isSeries ? "/series" : "/movies"}?genre=${encodeURIComponent(g)}`} className="tag tag-on-art hover:bg-white/15">
                    {g}
                  </Link>
                ))}
              </div>
              <h1 className="display text-[clamp(38px,5.6vw,88px)]">{title.name}</h1>
              {title.originalName && <p className="mt-3 font-mono text-[12.5px] uppercase tracking-[0.16em] text-white/55">{title.originalName}</p>}
              <p className="mt-4 max-w-[560px] text-[17px] font-medium italic text-white/80">{title.tagline}</p>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14.5px] font-semibold text-white/85">
                <span className="flex items-center gap-1.5">
                  <Star size={16} className="fill-star text-star" /> {title.rating.toFixed(1)}
                </span>
                <span>{title.year}</span>
                <span className="flex items-center gap-1.5">
                  <Clock size={15} /> {isSeries ? `${title.seasons} сез. · ~${title.runtime} мин / серия` : fmtRuntime(title.runtime)}
                </span>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href={playHref} className="btn btn-primary h-[54px] px-7 text-[15.5px]">
                  {done ? <RotateCcw size={18} /> : <Play size={18} className="fill-current" />}
                  {label}
                </Link>
                <button className="btn btn-glass h-[54px]" onClick={() => setSheet(true)}>
                  <HardDrive size={18} />
                  <span className="max-w-[170px] truncate">{okSource ? okSource.name : "Источник"}</span>
                  <ChevronDown size={15} />
                </button>
                <button
                  className="btn btn-glass h-[54px]"
                  aria-pressed={isSaved}
                  onClick={() => toggleSaved(title.id)}
                >
                  {isSaved ? <BookmarkCheck size={18} className="text-accent" /> : <Bookmark size={18} />}
                  {isSaved ? "В медиатеке" : "Сохранить"}
                </button>
              </div>
              {resume && <ProgressBar value={ratio(resume)} className="mt-6 max-w-[360px]" />}
            </div>
          </div>
        </div>
      </section>

      {/* Описание и факты */}
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <section aria-labelledby="about">
            <h2 id="about" className="h-section mb-4">
              О {isSeries ? "сериале" : "фильме"}
            </h2>
            <p className={`max-w-[760px] text-[16.5px] leading-[1.7] text-fg2 ${!open && long ? "line-clamp-3" : ""}`}>{title.synopsis}</p>
            {long && (
              <button className="mt-3 text-[13.5px] font-bold text-accent hover:underline" onClick={() => setOpen(!open)} aria-expanded={open}>
                {open ? "Свернуть" : "Читать полностью"}
              </button>
            )}
          </section>

          {isSeries && (
            <section className="mt-12" aria-labelledby="eps">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 id="eps" className="h-section">
                  Серии
                </h2>
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Сезоны">
                  {seasons.map((s) => (
                    <button key={s} role="tab" aria-selected={season === s} className="chip" onClick={() => setSeason(s)}>
                      Сезон {s}
                    </button>
                  ))}
                </div>
              </div>
              <ul className="space-y-3">
                {seasonEps.map((e) => {
                  const p = progByEp.get(e.id);
                  const r = ratio(p);
                  const out = !released(e);
                  const watched = r >= 0.95;
                  const body = (
                    <>
                      <span className="relative aspect-video w-[132px] shrink-0 overflow-hidden rounded-ctl sm:w-[200px]">
                        <Art art={title.art} variant="wide" shift={e.number + e.season * 3} />
                        {!out && (
                          <span className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition group-hover:bg-black/35 group-hover:opacity-100">
                            <span className="grid h-11 w-11 place-items-center rounded-full bg-accent text-accent-fg">
                              <Play size={18} className="ml-0.5 fill-current" />
                            </span>
                          </span>
                        )}
                        {r > 0 && !watched && <ProgressBar value={r} className="absolute inset-x-0 bottom-0 rounded-none" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-fg3">
                          Серия {e.number} · {e.runtime} мин
                          {watched && (
                            <span className="flex items-center gap-1 text-ok">
                              <Check size={12} /> просмотрено
                            </span>
                          )}
                          {r > 0 && !watched && <span className="text-accent">{fmtTime(p!.position)}</span>}
                        </span>
                        <span className="mt-1 block truncate text-[16px] font-bold tracking-tight">{e.name}</span>
                        <span className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-fg3 max-sm:hidden">{e.synopsis}</span>
                        {out && (
                          <span className="mt-2 inline-flex items-center gap-1.5 rounded-[calc(var(--r)*0.35)] border border-line2 px-2 py-1 text-[12px] font-semibold text-fg2">
                            Выйдет {fmtDate(e.airDate)}
                          </span>
                        )}
                      </span>
                    </>
                  );
                  return (
                    <li key={e.id}>
                      {out ? (
                        <div className="flex items-center gap-4 rounded-card border border-dashed border-line p-3 opacity-60" aria-disabled="true">
                          {body}
                        </div>
                      ) : (
                        <Link
                          href={`/watch/${title.slug}?ep=${e.id}`}
                          className="group flex items-center gap-4 rounded-card border border-line bg-surface p-3 transition hover:border-line2 hover:bg-surface2"
                        >
                          {body}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <aside className="panel h-fit divide-y divide-line self-start" aria-label="Информация">
          <Fact k="Режиссёр" v={title.director || "—"} />
          <Fact k="В ролях" v={title.cast.length ? title.cast.join(", ") : "—"} />
          <Fact k="Год" v={String(title.year)} />
          <Fact k="Качество" v={title.quality} />
          <Fact k="Звук" v="Русский · Английский · Оригинал" />
          <Fact k="Субтитры" v="Русские · Английские" />
          <Fact k="Возраст" v={title.age} />
        </aside>
      </div>

      {similar.length > 0 && (
        <Rail title="Похожее" kicker="По жанрам">
          {similar.map((t) => (
            <RailItem key={t.id}>
              <PosterCard title={t} />
            </RailItem>
          ))}
        </Rail>
      )}

      {sheet && (
        <SourceSheet
          sources={sources}
          slug={title.slug}
          episodeId={current?.id ?? 0}
          resumeAt={resume?.position ?? 0}
          heading={current ? `${title.name} · С${current.season}Е${current.number}` : title.name}
          onClose={() => setSheet(false)}
        />
      )}
    </div>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="px-5 py-4">
      <dt className="kicker mb-1.5">{k}</dt>
      <dd className="text-[14.5px] font-semibold leading-snug text-fg">{v}</dd>
    </div>
  );
}
