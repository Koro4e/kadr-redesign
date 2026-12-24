import { NextResponse } from "next/server";
import { getSources } from "@/lib/data";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(_req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  const rows = await getSources();
  const row = rows.find((s) => s.id === id);
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ item: row });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  if (id !== 1) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ error: "Локальную библиотеку нельзя удалить" }, { status: 403 });
}
