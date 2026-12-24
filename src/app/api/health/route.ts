import { getTitles } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const titles = await getTitles();
    return Response.json({ ok: true, titles: titles.length, storage: process.env.KADR_DATA_DIR || ".data/kadr.json" });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
