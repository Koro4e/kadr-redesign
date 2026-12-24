import { NextResponse } from "next/server";
import { BackendError, clearAllProgress, getProgress, saveProgress } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ items: await getProgress() });
  } catch (e) {
    return NextResponse.json({ items: [], error: String(e) }, { status: 502 });
  }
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
  try {
    await saveProgress({ titleId, episodeId: Number.isFinite(episodeId) ? episodeId : 0, position, duration });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const status = e instanceof BackendError ? e.status : 502;
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "backend error" }, { status });
  }
}

/** ?titleId=… — убрать тайтл из «Продолжить», без параметра — сбросить всё. */
export async function DELETE(req: Request) {
  const titleId = Number(new URL(req.url).searchParams.get("titleId"));
  try {
    if (Number.isInteger(titleId) && titleId > 0) {
      const { deleteProgress } = await import("@/lib/data");
      await deleteProgress(String(titleId));
    } else {
      await clearAllProgress();
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "error" }, { status: 502 });
  }
}
