import { NextResponse } from "next/server";
import { BackendError, getSavedIds, toggleSavedId } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ ids: await getSavedIds() });
  } catch (e) {
    return NextResponse.json({ ids: [], error: String(e) }, { status: 502 });
  }
}

/** Переключает «сохранено» для тайтла (favorites в бэкенде KADR). */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const titleId = Number(body?.titleId);
  if (!Number.isInteger(titleId) || titleId <= 0) {
    return NextResponse.json({ error: "titleId required" }, { status: 400 });
  }
  try {
    const saved = await toggleSavedId(titleId);
    return NextResponse.json({ saved });
  } catch (e) {
    const status = e instanceof BackendError ? e.status : 502;
    return NextResponse.json({ error: e instanceof Error ? e.message : "backend error" }, { status });
  }
}
