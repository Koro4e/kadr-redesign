import { NextResponse } from "next/server";
import { addSearchHistory, clearSearchHistory, getSearchHistory } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ items: await getSearchHistory() });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const query = String(body?.query ?? "").trim().slice(0, 80);
  if (query.length < 2) return NextResponse.json({ error: "too short" }, { status: 400 });
  await addSearchHistory(query);
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  await clearSearchHistory();
  return NextResponse.json({ ok: true });
}
