import { NextResponse } from "next/server";
import { getSavedIds, toggleSavedId } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ ids: await getSavedIds() });
}

/** Переключает «сохранено» для тайтла. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const titleId = Number(body?.titleId);
  if (!Number.isInteger(titleId) || titleId <= 0) {
    return NextResponse.json({ error: "titleId required" }, { status: 400 });
  }
  const saved = await toggleSavedId(titleId);
  return NextResponse.json({ saved });
}
