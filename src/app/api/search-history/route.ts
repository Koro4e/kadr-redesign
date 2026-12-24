import { NextResponse } from "next/server";
import { clearSearchHistory, getSearchHistory } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ items: await getSearchHistory() });
  } catch {
    return NextResponse.json({ items: [] });
  }
}

/** История поиска живёт в бэкенде KADR и наполняется его поиском; POST оставлен no-op для совместимости. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const query = String(body?.query ?? "").trim().slice(0, 80);
  if (query.length < 2) return NextResponse.json({ error: "too short" }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  await clearSearchHistory();
  return NextResponse.json({ ok: true });
}
