"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, History, Search, Star, User, X } from "lucide-react";
import { useApp } from "./AppProvider";
import Art from "./Art";
import type { TitleDTO } from "@/lib/types";

const norm = (s: string) => s.toLowerCase().replaceAll("ё", "е").trim();

function score(t: TitleDTO, q: string): number {
  const name = norm(t.name);
  const orig = norm(t.originalName ?? "");
  if (name.startsWith(q) || orig.startsWith(q)) return 100;
  if (name.includes(q) || orig.includes(q)) return 80;
  if (t.genres.some((g) => norm(g).includes(q))) return 60;
  if (norm(t.director).includes(q)) return 50;
  if (t.cast.some((c) => norm(c).includes(q))) return 45;
  if (String(t.year) === q) return 40;
  if (norm(t.synopsis).includes(q)) return 20;
  return 0;
}

export default function SearchPalette() {
  const { titles, closePalette } = useApp();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    document.body.style.overflow = "hidden";
    fetch("/api/search-history")
      .then((r) => r.json())
      .then((d) => setHistory(d.items ?? []))
      .catch(() => {});
    return () => {
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, []);

  const nq = norm(q);

  const results = useMemo(() => {
    if (nq.length < 1) return [];
    return titles
      .map((t) => ({ t, s: score(t, nq) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || b.t.rating - a.t.rating)
      .map((x) => x.t);
  }, [nq, titles]);

  const people = useMemo(() => {
    if (nq.length < 2) return [];
    const set = new Set<string>();
    for (const t of titles) {
      if (norm(t.director).includes(nq)) set.add(t.director);
      for (const c of t.cast) if (norm(c).includes(nq)) set.add(c.replace(/ \(.*\)/, ""));
    }
    return [...set].slice(0, 4);
  }, [nq, titles]);

  const genres = useMemo(() => [...new Set(titles.flatMap((t) => t.genres))].sort(), [titles]);

  const rows = results.slice(0, 8);

  useEffect(() => setActive(0), [nq]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const remember = (query: string) => {
    if (query.trim().length < 2) return;
    fetch("/api/search-history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: query.trim() }),
    }).catch(() => {});
  };

  const open = (t: TitleDTO) => {
    remember(q);
    closePalette();
    router.push(`/title/${t.slug}`);
  };

  const clearHistory = () => {
    setHistory([]);
    fetch("/api/search-history", { method: "DELETE" }).catch(() => {});
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closePalette();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(rows.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter" && rows[active] && document.activeElement === inputRef.current) {
      e.preventDefault();
      open(rows[active]);
    } else if (e.key === "Tab" && dialogRef.current) {
      const f = dialogRef.current.querySelectorAll<HTMLElement>("button, a, input");
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/60 px-3 pt-[8vh] backdrop-blur-sm anim-fade md:pt-[11vh]"
      onMouseDown={(e) => e.target === e.currentTarget && closePalette()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Поиск"
        onKeyDown={onKeyDown}
        className="anim-sheet flex max-h-[78vh] w-full max-w-[720px] flex-col overflow-hidden rounded-big border border-line2 bg-surface shadow-[var(--shadow)]"
      >
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search size={20} className="text-fg3" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Название, жанр, актёр, режиссёр…"
            className="h-16 min-w-0 flex-1 bg-transparent text-[18px] font-semibold tracking-tight text-fg outline-none placeholder:text-fg3 focus-visible:outline-none"
            aria-label="Запрос"
            autoComplete="off"
            spellCheck={false}
          />
          {q && (
            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setQ("")} aria-label="Очистить запрос">
              <X size={18} />
            </button>
          )}
          <button className="kbd" onClick={closePalette} aria-label="Закрыть поиск">
            esc
          </button>
        </div>

        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto p-3">
          {nq.length === 0 && (
            <div className="space-y-6 p-2">
              {history.length > 0 && (
                <section>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="kicker flex items-center gap-2">
                      <History size={13} /> Недавние запросы
                    </h3>
                    <button onClick={clearHistory} className="text-[12px] font-semibold text-fg3 hover:text-fg">
                      Очистить
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {history.map((h) => (
                      <button key={h} className="chip" onClick={() => setQ(h)}>
                        {h}
                      </button>
                    ))}
                  </div>
                </section>
              )}
              <section>
                <h3 className="kicker mb-2">Жанры</h3>
                <div className="flex flex-wrap gap-2">
                  {genres.map((g) => (
                    <button key={g} className="chip" onClick={() => setQ(g)}>
                      {g}
                    </button>
                  ))}
                </div>
              </section>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] text-fg3">
                <span>
                  <span className="kbd">↑</span> <span className="kbd">↓</span> выбор
                </span>
                <span>
                  <span className="kbd">↵</span> открыть
                </span>
                <span>
                  <span className="kbd">esc</span> закрыть
                </span>
              </p>
            </div>
          )}

          {nq.length > 0 && people.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2 px-2 pt-1">
              <span className="kicker mr-1 flex items-center gap-1.5">
                <User size={13} /> Люди
              </span>
              {people.map((p) => (
                <button key={p} className="chip" onClick={() => setQ(p)}>
                  {p}
                </button>
              ))}
            </div>
          )}

          {nq.length > 0 && rows.length > 0 && (
            <ul role="listbox" aria-label="Результаты" className="space-y-1">
              {rows.map((t, i) => (
                <li key={t.id} role="option" aria-selected={i === active}>
                  <button
                    data-idx={i}
                    onClick={() => open(t)}
                    onMouseMove={() => setActive(i)}
                    className={`flex w-full items-center gap-4 rounded-card p-2 pr-4 text-left transition-colors ${
                      i === active ? "bg-surface2 ring-1 ring-line2" : ""
                    }`}
                  >
                    <span className="relative h-[66px] w-[44px] shrink-0 overflow-hidden rounded-[calc(var(--r)*0.35)]">
                      <Art art={t.art} variant="poster" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-bold tracking-tight">{t.name}</span>
                      <span className="block truncate text-[12.5px] text-fg3">
                        {t.kind === "movie" ? "Фильм" : "Сериал"} · {t.year} · {t.genres.join(", ")}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-[13px] font-bold text-fg2">
                      <Star size={13} className="fill-star text-star" />
                      {t.rating.toFixed(1)}
                    </span>
                    {i === active && <CornerDownLeft size={15} className="shrink-0 text-fg3" />}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {nq.length > 0 && rows.length === 0 && (
            <div className="grid place-items-center gap-3 px-6 py-14 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-card border border-line text-fg3">
                <Search size={22} />
              </div>
              <p className="text-[17px] font-bold">Ничего не нашли по «{q}»</p>
              <p className="max-w-sm text-[13.5px] text-fg3">
                Проверьте написание или попробуйте жанр: «драма», «фантастика», «комедия».
              </p>
              <button className="btn btn-soft btn-sm" onClick={() => setQ("")}>
                Сбросить запрос
              </button>
            </div>
          )}
        </div>

        {nq.length > 0 && rows.length > 0 && (
          <div className="flex items-center justify-between border-t border-line px-5 py-3 text-[12.5px] text-fg3">
            <span>
              Найдено: {results.length}
              {results.length > rows.length ? ` · показаны первые ${rows.length}` : ""}
            </span>
            <span className="hidden items-center gap-3 sm:flex">
              <span>
                <span className="kbd">↑</span> <span className="kbd">↓</span>
              </span>
              <span>
                <span className="kbd">↵</span> открыть
              </span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
