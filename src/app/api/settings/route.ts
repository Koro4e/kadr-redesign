import { NextResponse } from "next/server";
import { getSettings, saveSettings } from "@/lib/data";
import type { Settings } from "@/lib/types";

export const dynamic = "force-dynamic";

const THEMES = ["graphite", "cinema", "nocturne", "paper", "mono"];

export async function GET() {
  return NextResponse.json(await getSettings());
}

export async function PUT(req: Request) {
  let body: Partial<Settings>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const patch: Partial<Settings> = {};
  if (typeof body.theme === "string" && THEMES.includes(body.theme)) patch.theme = body.theme;
  if (body.density === "comfortable" || body.density === "compact") patch.density = body.density;
  for (const k of ["reduceMotion", "autoplayNext", "resume", "skipIntro"] as const) {
    if (typeof body[k] === "boolean") patch[k] = body[k];
  }
  if (body.subtitles === "off" || body.subtitles === "ru" || body.subtitles === "en") patch.subtitles = body.subtitles;
  if (body.subtitleSize === "s" || body.subtitleSize === "m" || body.subtitleSize === "l") patch.subtitleSize = body.subtitleSize;
  if (body.audio === "ru" || body.audio === "en" || body.audio === "orig") patch.audio = body.audio;
  if (typeof body.speed === "number" && body.speed >= 0.5 && body.speed <= 2) patch.speed = body.speed;
  return NextResponse.json(await saveSettings(patch));
}
