"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Check, History, Play, Trash2 } from "lucide-react";
import Art from "./Art";
import { useApp } from "./AppProvider";
import { PosterCard, WideCard } from "./Cards";
import { fmtAgo } from "@/lib/format";
import type { EpisodeDTO, ProgressDTO, TitleDTO } from "@/lib/types";

type Row = { title: TitleDTO; progress: ProgressDTO; episode: EpisodeDTO | null };
type Tab = "continue" | "saved" | "history";
type SavedSort = "recent" | "rating" | "name";

export default function LibraryView({
  continueRows,
  historyRows,
  savedOrder,
}: {
  continueRows: Row[];
  historyRows: Row[];
  savedOrder: number[];
}) {
  const router = useRouter();
  const { titles, saved, toast } = useApp();
  const [tab, setTab] = useState<Tab>("continue");
  const [sort, setSort] = useState<SavedSort>("recent");
  const [hidden, setHidden] = useState<number[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);

  const byId = useMemo(() => new Map(titles.map((t) => [t.id, t])), [titles]);
  const cont = continueRows.filter((r) => !hidden.includes(r.title.id));

  const savedTitles = useMemo(() => {
    const order = new Map(savedOrder.map((id, i) => [id, i]));
    const list = [...saved].map((id) => byId.get(id)).filter((t): t is TitleDTO => !!t);
    return list.sort((a, b) => {
      if (sort === "rating") return b.rating - a.rating;
      if (sort === "name") return a.name.localeCompare(b.name, "ru");
      return (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999);
    });
  }, [saved, savedOrder, byId, sort]);

  const removeContinue = async (id: number, name: string) => {
    setHidden((h) => [...h, id]);
    const r = await fetch(`/api/progress?titleId=${id}`, { method: "DELETE" }).catch(() => null);
    if (r?.ok) {
      toast(`«${name}» убран из списка`);
      router.refresh();
    } else {
      setHidden((h) => h.filter((x) => x !== id));
      toast("Не удалось убрать", "error");
    }
  };

  const clearAll = async () => {
    const r = await fetch("/api/progress", { method: "DELETE" }).catch(() => null);
    setConfirmClear(false);
    if (r?.ok) {
      toast("История очищена");
      router.refresh();
    } else toast("Не удалось очистить", "error");
  };

  const tabs: { id: Tab; label: string; count: number; icon: typeof Play }[] = [
    { id: "continue", label: "Продолжить", count: cont.length, icon: Play },
    { id: "saved", label: "Сохранённое", count: savedTitles.length, icon: Bookmark },
    { id: "history", label: "История", count: historyRows.length, icon: History },
  ];

  return (
    <div className="pt-2">
      <header className="anim-up mb-8">
        <p className="kicker mb-2">Ваше</p>
        <h1 className="display text-[clamp(40px,5vw,72px)]">Медиатека</h1>
      </header>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Разделы медиатеки">
          {tabs.map(({ id, label, count, icon: Icon }) => (
            <button key={id} role="tab" aria-selected={tab === id} className="chip !h-11 !px-4 text-[14px]" onClick={() => setTab(id)}>
              <Icon size={15} /> {label}
              <span className="font-mono text-[11.5px] opacity-70">{count}</span>
            </button>
          ))}
        </div>
        {tab === "saved" && savedTitles.length > 1 && (
          <div className="flex gap-1.5" role="group" aria-label="Сортировка">
            {([["recent", "Недавние"], ["rating", "Рейтинг"], ["name", "А–Я"]] as const).map(([id, l]) => (
              <button key={id} className="chip" aria-pressed={sort === id} onClick={() => setSort(id)}>
                {l}
              </button>
            ))}
          </div>
        )}
        {tab === "history" && historyRows.length > 0 && (
          <div className="flex items-center gap-2">
            {confirmClear ? (
              <>
                <span className="text-[13px] text-fg2">Очистить весь прогресс?</span>
                <button className="btn btn-sm bg-danger text-white" onClick={clearAll}>
                  Да, очистить
                </button>
                <button className="btn btn-soft btn-sm" onClick={() => setConfirmClear(false)}>
                  Отмена
                </button>
              </>
            ) : (
              <button className="btn btn-soft btn-sm" onClick={() => setConfirmClear(true)}>
                <Trash2 size={15} /> Очистить историю
              </button>
            )}
          </div>
        )}
      </div>

      {tab === "continue" &&
        (cont.length ? (
          <div className="grid gap-[var(--gap)] [grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))]">
            {cont.map((r) => (
              <WideCard
                key={r.title.id}
                title={r.title}
                progress={r.progress}
                episode={r.episode}
                onRemove={() => removeContinue(r.title.id, r.title.name)}
              />
            ))}
          </div>
        ) : (
          <Empty icon={Play} title="Пока нечего продолжать" text="Начните любой фильм или сериал — недосмотренное появится здесь." href="/movies" cta="Открыть каталог" />
        ))}

      {tab === "saved" &&
        (savedTitles.length ? (
          <div className="grid gap-x-[var(--gap)] gap-y-9 [grid-template-columns:repeat(auto-fill,minmax(var(--card-min),1fr))]">
            {savedTitles.map((t) => (
              <PosterCard key={t.id} title={t} />
            ))}
          </div>
        ) : (
          <Empty icon={Bookmark} title="Медиатека пуста" text="Нажмите закладку на постере, чтобы сохранить фильм или сериал на потом." href="/movies" cta="Найти что посмотреть" />
        ))}

      {tab === "history" &&
        (historyRows.length ? (
          <ul className="space-y-3">
            {historyRows.map((r) => (
              <li key={`${r.title.id}-${r.progress.episodeId}`}>
                <Link
                  href={`/watch/${r.title.slug}${r.progress.episodeId ? `?ep=${r.progress.episodeId}&start=0` : "?start=0"}`}
                  className="group flex items-center gap-4 rounded-card border border-line bg-surface p-3 transition hover:border-line2 hover:bg-surface2"
                >
                  <span className="relative aspect-video w-[120px] shrink-0 overflow-hidden rounded-ctl sm:w-[176px]">
                    <Art art={r.title.art} variant="wide" shift={r.episode?.number ?? 0} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ok">
                      <Check size={12} /> просмотрено · {fmtAgo(r.progress.updatedAt)}
                    </span>
                    <span className="mt-1 block truncate text-[17px] font-bold tracking-tight">{r.title.name}</span>
                    <span className="block truncate text-[13px] text-fg3">
                      {r.episode ? `С${r.episode.season} · Е${r.episode.number} — ${r.episode.name}` : `${r.title.year} · ${r.title.genres.join(", ")}`}
                    </span>
                  </span>
                  <span className="btn btn-soft btn-sm hidden sm:inline-flex">
                    <Play size={14} className="fill-current" /> Ещё раз
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty icon={History} title="История пуста" text="Досмотренные фильмы и серии будут собираться здесь." href="/" cta="На главную" />
        ))}
    </div>
  );
}

function Empty({ icon: Icon, title, text, href, cta }: { icon: typeof Play; title: string; text: string; href: string; cta: string }) {
  return (
    <div className="grid place-items-center gap-4 rounded-big border border-dashed border-line2 px-6 py-24 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-card border border-line text-fg3">
        <Icon size={26} />
      </div>
      <h2 className="text-[22px] font-extrabold tracking-tight">{title}</h2>
      <p className="max-w-md text-[14.5px] text-fg3">{text}</p>
      <Link href={href} className="btn btn-primary">
        {cta}
      </Link>
    </div>
  );
}
