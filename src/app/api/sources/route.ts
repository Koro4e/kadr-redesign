import { NextResponse } from "next/server";
import { addSource, getSources } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ items: await getSources() });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim().slice(0, 60);
  const address = String(body?.address ?? "").trim().slice(0, 300);
  const kind = body?.kind === "local" || body?.kind === "jellyfin" || body?.kind === "hls" ? body.kind : "hls";
  if (!name || !address) {
    return NextResponse.json({ error: "Укажите название и адрес" }, { status: 400 });
  }
  const item = await addSource({ name, address, kind });
  return NextResponse.json({ item });
}
