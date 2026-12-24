import CatalogView from "@/components/CatalogView";
import { getProgress, getTitles, latestByTitle } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Сериалы — KADR" };

export default async function SeriesPage({ searchParams }: { searchParams: Promise<{ genre?: string }> }) {
  const { genre } = await searchParams;
  const [titles, prog] = await Promise.all([getTitles(), getProgress()]);
  return (
    <CatalogView
      kind="series"
      titles={titles.filter((t) => t.kind === "series")}
      progress={Object.fromEntries(latestByTitle(prog))}
      initialGenre={genre}
    />
  );
}
