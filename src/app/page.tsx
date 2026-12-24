import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import Art from "@/components/Art";
import { PosterCard, RankCard } from "@/components/Cards";
import Hero, { type HeroItem } from "@/components/Hero";
import ContinueRail from "@/components/ContinueRail";
import Rail, { RailItem } from "@/components/Rail";
import { Reveal } from "@/components/Reveal";
import { dayLabel, fmtDate } from "@/lib/format";
import { getEpisodesByIds, getProgress, getTitles, getUpcoming, latestByTitle } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [titles, progressRows, upcomingRows] = await Promise.all([getTitles(), getProgress(), getUpcoming(0, 14)]);
  const latest = latestByTitle(progressRows);
  const byId = new Map(titles.map((t) => [t.id, t]));

  const unfinished = [...latest.values()].filter((p) => p.duration > 0 && p.position / p.duration < 0.97 && p.position > 20);
  const eps = await getEpisodesByIds(unfinished.map((p) => p.episodeId).filter(Boolean));
  const epById = new Map(eps.map((e) => [e.id, e]));

  // Бэкенд не отдаёт «featured» — собираем героя из самых рейтинговых тайтлов с настоящим backdrop'ом.
  const heroPool = titles
    .filter((t) => t.backdropUrl && t.rating >= 7)
    .sort((a, b) => b.rating - a.rating || b.year - a.year);
  const heroItems: HeroItem[] = heroPool.slice(0, 5).map((t) => {
    const p = unfinished.find((u) => u.titleId === t.id) ?? null;
    return { title: t, progress: p, episode: p?.episodeId ? (epById.get(p.episodeId) ?? null) : null };
  });

  const continueItems = unfinished
    .map((p) => ({ p, t: byId.get(p.titleId), e: p.episodeId ? (epById.get(p.episodeId) ?? null) : null }))
    .filter((x): x is { p: typeof x.p; t: NonNullable<typeof x.t>; e: typeof x.e } => !!x.t)
    .map((x) => ({ progress: x.p, title: x.t, episode: x.e }));

  const top = [...titles].sort((a, b) => b.rating - a.rating).slice(0, 6);
  const fresh = titles.slice(0, 8);
  const movies = titles.filter((t) => t.kind === "movie");
  const series = titles.filter((t) => t.kind === "series");
  const scifi = titles.filter((t) => t.genres.includes("Фантастика"));
  const weekAgo = Date.now() - 7 * 86400000;

  const upcoming = upcomingRows
    .map((e) => ({ e, t: byId.get(e.titleId) }))
    .filter((x): x is { e: typeof x.e; t: NonNullable<typeof x.t> } => !!x.t)
    .slice(0, 4);

  return (
    <div className="pb-6">
      <Hero items={heroItems} />

      {continueItems.length > 0 && (
        <Reveal>
          <ContinueRail items={continueItems} />
        </Reveal>
      )}

      <Reveal>
        <Rail title="Выбор по рейтингу" kicker="Топ-6 библиотеки">
          {top.map((t, i) => (
            <RailItem key={t.id} size="rank">
              <RankCard title={t} rank={i + 1} />
            </RailItem>
          ))}
        </Rail>
      </Reveal>

      <Reveal>
        <Rail title="Новое в библиотеке" kicker="Добавлено недавно" href="/movies" hrefLabel="В каталог">
          {fresh.map((t) => (
            <RailItem key={t.id}>
              <PosterCard title={t} badge={new Date(t.addedAt).getTime() > weekAgo ? "Новое" : undefined} />
            </RailItem>
          ))}
        </Rail>
      </Reveal>

      <Reveal>
        <Rail title="Фильмы" kicker={`${movies.length} в каталоге`} href="/movies">
          {movies.map((t) => (
            <RailItem key={t.id}>
              <PosterCard title={t} progress={latest.get(t.id)} />
            </RailItem>
          ))}
        </Rail>
      </Reveal>

      <Reveal>
        <Rail title="Сериалы" kicker={`${series.length} в каталоге`} href="/series">
          {series.map((t) => (
            <RailItem key={t.id}>
              <PosterCard title={t} progress={latest.get(t.id)} />
            </RailItem>
          ))}
        </Rail>
      </Reveal>

      {upcoming.length > 0 && (
        <Reveal>
          <section className="mt-14" aria-labelledby="soon">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="kicker mb-1.5 flex items-center gap-2">
                  <CalendarDays size={13} /> Ближайшие две недели
                </p>
                <h2 id="soon" className="h-section">
                  Выходят в расписании
                </h2>
              </div>
              <Link href="/calendar" className="btn btn-ghost btn-sm">
                Всё расписание <ArrowRight size={15} />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {upcoming.map(({ e, t }) => (
                <Link
                  key={e.id}
                  href={`/title/${t.slug}`}
                  className="group flex items-center gap-4 rounded-card border border-line bg-surface p-3 transition hover:border-line2 hover:bg-surface2"
                >
                  <span className="relative h-[68px] w-[112px] shrink-0 overflow-hidden rounded-ctl">
                    <Art art={t.art} variant="wide" shift={e.number} />
                  </span>
                  <span className="min-w-0">
                    <span className="kicker block text-accent">
                      {dayLabel(e.airDate)} · {fmtDate(e.airDate)}
                    </span>
                    <span className="mt-1 block truncate text-[14.5px] font-bold tracking-tight">{t.name}</span>
                    <span className="block truncate text-[12.5px] text-fg3">
                      С{e.season} · Е{e.number} — {e.name}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {scifi.length > 1 && (
        <Reveal>
          <Rail title="Фантастика" kicker="Подборка жанра" href="/movies?genre=Фантастика">
            {scifi.map((t) => (
              <RailItem key={t.id}>
                <PosterCard title={t} progress={latest.get(t.id)} />
              </RailItem>
            ))}
          </Rail>
        </Reveal>
      )}
    </div>
  );
}
