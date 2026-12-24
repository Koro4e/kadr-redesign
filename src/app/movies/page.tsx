import CatalogView from "@/components/CatalogView";
import { getProgress, getTitles, latestByTitle } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Фильмы — KADR" };

export default async function MoviesPage({ searchParams }: { searchParams: Promise<{ genre?: string }> }) {
  const { genre } = await searchParams;
  const [titles, prog] = await Promise.all([getTitles(), getProgress()]);
  return (
    <CatalogView
      kind="movie"
      titles={titles.filter((t) => t.kind === "movie")}
      progress={Object.fromEntries(latestByTitle(prog))}
      initialGenre={genre}
    />
  );
}
