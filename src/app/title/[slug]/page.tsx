import { notFound } from "next/navigation";
import TitleView from "@/components/TitleView";
import { getEpisodes, getProgress, getSources, getTitleBySlug, getTitles } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = await getTitleBySlug(slug);
  return { title: t ? `${t.name} — KADR` : "Не найдено — KADR" };
}

export default async function TitlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const title = await getTitleBySlug(slug);
  if (!title) notFound();

  const [all, episodes, progress, sources] = await Promise.all([
    getTitles(),
    title.kind === "series" ? getEpisodes(title.id) : Promise.resolve([]),
    getProgress(),
    getSources(),
  ]);

  const similar = all
    .filter((t) => t.id !== title.id)
    .map((t) => ({ t, s: t.genres.filter((g) => title.genres.includes(g)).length + (t.kind === title.kind ? 0.5 : 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || b.t.rating - a.t.rating)
    .slice(0, 8)
    .map((x) => x.t);

  return (
    <TitleView
      title={title}
      episodes={episodes}
      progress={progress.filter((p) => p.titleId === title.id)}
      sources={sources}
      similar={similar}
    />
  );
}
