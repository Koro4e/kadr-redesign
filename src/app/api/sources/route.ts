import { NextResponse } from "next/server";
import { getSources } from "@/lib/data";

export const dynamic = "force-dynamic";

/** В KADR единственный источник — локальная библиотека бэкенда; добавление внешних источников не поддерживается. */
export async function GET() {
  return NextResponse.json({ items: await getSources() });
}

export async function POST() {
  return NextResponse.json({ error: "Источники задаются в бэкенде KADR (sc serve)" }, { status: 403 });
}
