import { NextResponse } from "next/server";
import { deleteProgress, getProgress, saveProgress } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ items: await getProgress() });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const titleId = Number(body?.titleId);
  const episodeId = Number(body?.episodeId ?? 0);
  const position = Math.max(0, Math.round(Number(body?.position)));
  const duration = Math.max(0, Math.round(Number(body?.duration)));
  if (!Number.isInteger(titleId) || titleId <= 0 || !Number.isFinite(position) || !Number.isFinite(duration)) {
    return NextResponse.json({ error: "invalid payload" }, { status: 400 });
  }
  const ep = Number.isInteger(episodeId) && episodeId > 0 ? episodeId : 0;
  await saveProgress({ titleId, episodeId: ep, position, duration });
  return NextResponse.json({ ok: true });
}

/** ?titleId=… — убрать тайтл из «Продолжить», без параметра — сбросить всё. */
export async function DELETE(req: Request) {
  const titleId = Number(new URL(req.url).searchParams.get("titleId"));
  await deleteProgress(Number.isInteger(titleId) && titleId > 0 ? titleId : undefined);
  return NextResponse.json({ ok: true });
}
