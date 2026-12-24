import LibraryView from "@/components/LibraryView";
import { getEpisodesByIds, getProgress, getSavedIds, getTitles, latestByTitle } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Медиатека — KADR" };

export default async function LibraryPage() {
  const [titles, progress, savedIds] = await Promise.all([getTitles(), getProgress(), getSavedIds()]);
  const byId = new Map(titles.map((t) => [t.id, t]));
  const eps = await getEpisodesByIds(progress.map((p) => p.episodeId).filter(Boolean));
  const epById = new Map(eps.map((e) => [e.id, e]));

  const build = (p: (typeof progress)[number]) => {
    const title = byId.get(p.titleId);
    if (!title) return null;
    return { title, progress: p, episode: p.episodeId ? (epById.get(p.episodeId) ?? null) : null };
  };
  type Row = NonNullable<ReturnType<typeof build>>;

  const continueRows = [...latestByTitle(progress).values()]
    .filter((p) => p.duration > 0 && p.position / p.duration < 0.97 && p.position > 20)
    .map(build)
    .filter((r): r is Row => !!r);

  const historyRows = progress
    .filter((p) => p.duration > 0 && p.position / p.duration >= 0.95)
    .map(build)
    .filter((r): r is Row => !!r);

  return <LibraryView continueRows={continueRows} historyRows={historyRows} savedOrder={savedIds} />;
}
