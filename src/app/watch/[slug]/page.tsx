import { notFound } from "next/navigation";
import Player from "@/components/Player";
import { getEpisodes, getProgress, getSettings, getSources, getTitleBySlug } from "@/lib/data";
import { diffDays } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = await getTitleBySlug(slug);
  return { title: t ? `${t.name} — смотреть · KADR` : "Плеер — KADR" };
}

export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ep?: string; src?: string; start?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const title = await getTitleBySlug(slug);
  if (!title) notFound();

  const [episodes, progress, sources, settings] = await Promise.all([
    title.kind === "series" ? getEpisodes(title.id) : Promise.resolve([]),
    getProgress(),
    getSources(),
    getSettings(),
  ]);

  const released = episodes.filter((e) => diffDays(e.airDate) <= 0);
  const epId = Number(sp.ep);
  const episode =
    title.kind === "series"
      ? (released.find((e) => e.id === epId) ?? released[0] ?? null)
      : null;
  // у удалённых TMDB-тайтлов может не быть эпизодов — плеер покажет экран «источник недоступен»

  const idx = episode ? released.findIndex((e) => e.id === episode.id) : -1;
  const prev = idx > 0 ? released[idx - 1] : null;
  const next = idx >= 0 && idx < released.length - 1 ? released[idx + 1] : null;

  const rows = progress.filter((p) => p.titleId === title.id && p.episodeId === (episode?.id ?? 0));
  let startAt = 0;
  if (sp.start !== "0" && settings.resume && rows[0]) startAt = rows[0].position;
  if (sp.start && sp.start !== "0" && Number(sp.start) > 0) startAt = Number(sp.start);

  const srcId = Number(sp.src);
  const source = srcId
    ? (sources.find((s) => s.id === srcId) ?? null)
    : (sources.find((s) => s.enabled && s.status === "ok") ?? null);

  return (
    <Player
      key={`${title.id}-${episode?.id ?? 0}-${source?.id ?? 0}-${source?.status ?? ""}`}
      title={title}
      episode={episode}
      prev={prev}
      next={next}
      startAt={startAt}
      source={source}
    />
  );
}
