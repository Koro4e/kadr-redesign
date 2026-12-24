export const dynamic = "force-dynamic";

const API = (process.env.KADR_API_URL || "http://127.0.0.1:8788").replace(/\/+$/, "");

export async function GET() {
  try {
    const r = await fetch(`${API}/api/health`, { cache: "no-store" });
    if (!r.ok) return Response.json({ ok: false, backend: r.status }, { status: 502 });
    const data = await r.json();
    return Response.json({ ok: true, backend: API, titles: data.catalog_titles, tmdb: data.metadata?.available });
  } catch {
    return Response.json({ ok: false, backend: API }, { status: 502 });
  }
}
