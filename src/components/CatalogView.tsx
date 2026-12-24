"use client";

import { useMemo, useState } from "react";
import { Bookmark, ChevronDown, FilterX, SearchX } from "lucide-react";
import { PosterCard } from "./Cards";
import { useApp } from "./AppProvider";
import { plural } from "@/lib/format";
import type { ProgressDTO, TitleDTO } from "@/lib/types";

type Sort = "rating" | "year" | "added" | "name";

const SORTS: { id: Sort; label: string }[] = [
  { id: "rating", label: "По рейтингу" },
  { id: "year", label: "Сначала новые" },
  { id: "added", label: "Недавно добавленные" },
  { id: "name", label: "По алфавиту" },
];

export default function CatalogView({
  kind,
  titles,
  progress,
  initialGenre,
}: {
  kind: "movie" | "series";
  titles: TitleDTO[];
  progress: Record<number, ProgressDTO>;
  initialGenre?: string;
}) {
  const { saved } = useApp();
  const genres = useMemo(() => [...new Set(titles.flatMap((t) => t.genres))].sort((a, b) => a.localeCompare(b, "ru")), [titles]);
  const [genre, setGenre] = useState<string | null>(initialGenre && genres.includes(initialGenre) ? initialGenre : null);
  const [minRating, setMinRating] = useState(0);
  const [onlySaved, setOnlySaved] = useState(false);
  const [sort, setSort] = useState<Sort>("rating");

  const list = useMemo(() => {
    let r = titles.filter(
      (t) => (!genre || t.genres.includes(genre)) && t.rating >= minRating && (!onlySaved || saved.has(t.id)),
    );
    r = [...r].sort((a, b) => {
      switch (sort) {
        case "rating":
          return b.rating - a.rating;
        case "year":
          return b.year - a.year || b.rating - a.rating;
        case "added":
          return b.addedAt.localeCompare(a.addedAt);
        default:
          return a.name.localeCompare(b.name, "ru");
      }
    });
    return r;
  }, [titles, genre, minRating, onlySaved, sort, saved]);

  const dirty = genre !== null || minRating > 0 || onlySaved;
  const reset = () => {
    setGenre(null);
    setMinRating(0);
    setOnlySaved(false);
  };
  const word = kind === "movie" ? ["фильм", "фильма", "фильмов"] : ["сериал", "сериала", "сериалов"];

  return (
    <div className="pt-2">
      <header className="anim-up mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker mb-2">Каталог</p>
          <h1 className="display text-[clamp(40px,5vw,72px)]">{kind === "movie" ? "Фильмы" : "Сериалы"}</h1>
        </div>
        <p className="pb-1 text-[14px] text-fg3" aria-live="polite">
          <b className="font-mono text-[22px] font-bold text-fg">{list.length}</b>{" "}
          {plural(list.length, word[0], word[1], word[2])}
          {dirty && <span> из {titles.length}</span>}
        </p>
      </header>

      <div className="sticky top-[72px] z-20 -mx-4 mb-8 border-b border-line bg-bg/90 px-4 py-3 backdrop-blur-xl md:-mx-8 md:px-8">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="no-scrollbar -mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 py-1" role="group" aria-label="Жанр">
            <button className="chip" aria-pressed={genre === null} onClick={() => setGenre(null)}>
              Все жанры
            </button>
            {genres.map((g) => (
              <button key={g} className="chip" aria-pressed={genre === g} onClick={() => setGenre(genre === g ? null : g)}>
                {g}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5" role="group" aria-label="Минимальный рейтинг">
              {[0, 7, 8].map((r) => (
                <button key={r} className="chip" aria-pressed={minRating === r} onClick={() => setMinRating(r)}>
                  {r === 0 ? "Любой рейтинг" : `${r}+`}
                </button>
              ))}
            </div>
            <button className="chip" aria-pressed={onlySaved} onClick={() => setOnlySaved(!onlySaved)}>
              <Bookmark size={14} /> Сохранённое
            </button>
            <label className="sr-only" htmlFor="sort">
              Сортировка
            </label>
            <span className="relative">
              <select
                id="sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="chip cursor-pointer appearance-none pr-9 text-fg"
              >
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg3" />
            </span>
          </div>
        </div>
      </div>

      {list.length > 0 ? (
        <div className="grid gap-x-[var(--gap)] gap-y-9 [grid-template-columns:repeat(auto-fill,minmax(var(--card-min),1fr))]">
          {list.map((t, i) => (
            <div key={t.id} className="anim-up" style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}>
              <PosterCard title={t} progress={progress[t.id]} />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid place-items-center gap-4 rounded-big border border-dashed border-line2 px-6 py-24 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-card border border-line text-fg3">
            <SearchX size={26} />
          </div>
          <h2 className="text-[22px] font-extrabold tracking-tight">Ничего не подошло</h2>
          <p className="max-w-md text-[14.5px] text-fg3">
            {onlySaved && saved.size === 0
              ? "В медиатеке пока пусто — сохраните что-нибудь, и оно появится здесь."
              : "Под такие фильтры в каталоге ничего нет. Попробуйте ослабить условия."}
          </p>
          <button className="btn btn-primary" onClick={reset}>
            <FilterX size={17} /> Сбросить фильтры
          </button>
        </div>
      )}
    </div>
  );
}
