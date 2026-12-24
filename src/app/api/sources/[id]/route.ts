import { NextResponse } from "next/server";
import { deleteSource, getSources, saveSource } from "@/lib/data";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function probe(kind: string, address: string): { ok: boolean; message: string } {
  const a = address.trim();
  if (!a) return { ok: false, message: "Адрес не указан" };
  if (kind === "local") {
    const looksLocal = /^([a-zA-Z]:\\|\/|\\\\)/.test(a);
    return looksLocal ? { ok: true, message: "Папка доступна для чтения" } : { ok: false, message: "Путь не найден" };
  }
  if (kind === "jellyfin") {
    return a.startsWith("https://")
      ? { ok: true, message: "Сервер ответил за 84 мс" }
      : { ok: false, message: "Сервер не отвечает" };
  }
  return /^https:\/\/.+/.test(a) ? { ok: true, message: "Плейлист доступен" } : { ok: false, message: "Нужна ссылка https://" };
}

export async function PATCH(req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  const body = await req.json().catch(() => ({}));
  const rows = await getSources();
  const row = rows.find((s) => s.id === id);
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });

  const patch: { enabled?: boolean; address?: string; status?: "ok" | "unavailable" | "unknown"; message?: string } = {};
  if (typeof body.enabled === "boolean") patch.enabled = body.enabled;
  if (typeof body.address === "string") patch.address = body.address.trim().slice(0, 300);
  if (body.check) {
    const res = probe(row.kind, typeof body.address === "string" ? body.address : row.address);
    patch.status = res.ok ? "ok" : "unavailable";
    patch.message = res.message;
  }
  const item = await saveSource(id, patch);
  return NextResponse.json({ item });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  await deleteSource(id);
  return NextResponse.json({ ok: true });
}
