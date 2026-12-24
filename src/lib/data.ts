import "server-only";
import fs from "node:fs";
import path from "node:path";
import { buildEpisodes, SEED_SOURCES, SEED_TITLES } from "./seed";
import {
  DEFAULT_SETTINGS,
  type ArtStyle,
  type EpisodeDTO,
  type ProgressDTO,
  type Settings,
  type SourceDTO,
  type TitleDTO,
} from "./types";

/* ==========================================================================
   KADR v9 preview · file-backed data layer (no external DB required).
   The whole "database" is one small JSON file in `<cwd>/.data/kadr.json`.
   Replaces the previous Postgres/Drizzle layer. If you run this on Vercel,
   set KADR_DATA_DIR=/tmp so the file is writable.
   ========================================================================== */

const DATA_DIR = process.env.KADR_DATA_DIR || path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "kadr.json");

type TitleRow = {
  id: number;
  slug: string;
  name: string;
  originalName: string | null;
  kind: string;
  year: number;
  rating: number;
  runtime: number;
  seasons: number;
  genres: string[];
  synopsis: string;
  tagline: string;
  director: string;
  cast: string[];
  quality: string;
  age: string;
  artStyle: string;
  hueA: number;
  hueB: number;
  hueC: number;
  seed: number;
  featured: boolean;
  addedAt: string;
};

type EpisodeRow = {
  id: number;
  titleId: number;
  season: number;
  number: number;
  name: string;
  runtime: number;
  synopsis: string;
  airDate: string;
  seed: number;
};

type ProgressRow = {
  titleId: number;
  episodeId: number;
  position: number;
  duration: number;
  updatedAt: string;
};

type SavedRow = { titleId: number; createdAt: string };
type SourceRow = {
  id: number;
  name: string;
  kind: string;
  address: string;
  status: string;
  message: string;
  enabled: boolean;
  lastOkAt: string | null;
  lastCheckedAt: string | null;
};
type HistoryRow = { id: number; query: string; createdAt: string };

type DB = {
  version: 1;
  titles: TitleRow[];
  episodes: EpisodeRow[];
  progress: ProgressRow[];
  saved: SavedRow[];
  settings: Record<string, unknown>;
  searchHistory: HistoryRow[];
  sources: SourceRow[];
};

let cache: DB | null = null;

function addDays(days: number, from = new Date()): string {
  const d = new Date(from);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function freshDB(): DB {
  const now = new Date();
  const titles: TitleRow[] = SEED_TITLES.map((t, i) => ({
    id: i + 1,
    slug: t.slug,
    name: t.name,
    originalName: t.originalName ?? null,
    kind: t.kind,
    year: t.year,
    rating: t.rating,
    runtime: t.runtime,
    seasons: t.seasons,
    genres: t.genres,
    synopsis: t.synopsis,
    tagline: t.tagline,
    director: t.director,
    cast: t.cast,
    quality: t.quality,
    age: t.age,
    artStyle: t.artStyle,
    hueA: t.hue[0],
    hueB: t.hue[1],
    hueC: t.hue[2],
    seed: t.seed,
    featured: t.featured ?? false,
    addedAt: new Date(now.getTime() - t.addedDaysAgo * 86400000).toISOString(),
  }));
  const idBySlug = new Map(titles.map((t) => [t.slug, t.id]));

  const episodes: EpisodeRow[] = [];
  let epId = 0;
  for (const e of buildEpisodes()) {
    const titleId = idBySlug.get(e.titleSlug);
    if (!titleId) continue;
    episodes.push({
      id: ++epId,
      titleId,
      season: e.season,
      number: e.number,
      name: e.name,
      runtime: e.runtime,
      synopsis: e.synopsis,
      airDate: addDays(e.offsetDays, now),
      seed: e.seed,
    });
  }

  const progress: ProgressRow[] = [];
  const stamp = (agoDays: number) => new Date(now.getTime() - agoDays * 86400000).toISOString();
  const movie = (slug: string, positionSec: number, agoDays: number, runtimeMin: number) => {
    const titleId = idBySlug.get(slug);
    if (titleId) progress.push({ titleId, episodeId: 0, position: Math.round(positionSec), duration: runtimeMin * 60, updatedAt: stamp(agoDays) });
  };
  movie("nulevoi-meridian", 52 * 60 + 14, 0.2, 141);
  movie("steklyannyi-les", 31 * 60 + 40, 1.5, 94);
  movie("tikhii-gorod", 109 * 60, 12, 112);
  movie("plyonka", 18 * 60, 20, 87);

  const findEp = (slug: string, s: number, n: number) => {
    const titleId = idBySlug.get(slug);
    return episodes.find((e) => e.titleId === titleId && e.season === s && e.number === n);
  };
  const epProg = (slug: string, s: number, n: number, posSec: number | "full", agoDays: number) => {
    const ep = findEp(slug, s, n);
    if (!ep) return;
    progress.push({
      titleId: ep.titleId,
      episodeId: ep.id,
      position: posSec === "full" ? ep.runtime * 60 : Math.round(posSec),
      duration: ep.runtime * 60,
      updatedAt: stamp(agoDays),
    });
  };
  epProg("severnyi-kontur", 2, 1, "full", 3);
  epProg("severnyi-kontur", 2, 2, 18 * 60 + 22, 0.5);
  epProg("stantsiya-elizium", 2, 6, "full", 8);
  epProg("stantsiya-elizium", 3, 1, "full", 6);
  epProg("stantsiya-elizium", 3, 2, 22 * 60 + 5, 2);

  const saved: SavedRow[] = ["poslednii-mayak", "khroniki-tikhikh-vod", "steklyannyi-les", "dom-na-kamennoi"]
    .map((slug) => idBySlug.get(slug))
    .filter((id): id is number => typeof id === "number")
    .map((titleId) => ({ titleId, createdAt: now.toISOString() }));

  const sources: SourceRow[] = SEED_SOURCES.map((s, i) => ({
    id: i + 1,
    name: s.name,
    kind: s.kind,
    address: s.address,
    status: s.status,
    message: s.message,
    enabled: s.enabled,
    lastOkAt: s.status === "ok" ? stamp((i + 1) / 24) : stamp(2),
    lastCheckedAt: stamp((i + 1) / 24),
  }));

  const searchHistory: HistoryRow[] = ["маяк", "Тимур Азаров", "фантастика"].map((query, i) => ({
    id: i + 1,
    query,
    createdAt: stamp(0.3 + i),
  }));

  return { version: 1, titles, episodes, progress, saved, settings: { ...DEFAULT_SETTINGS }, searchHistory, sources };
}

function load(): DB {
  if (cache) return cache;
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as DB;
    if (parsed && parsed.version === 1 && Array.isArray(parsed.titles)) {
      cache = parsed;
      return cache;
    }
  } catch {
    /* file missing or unreadable — seed a fresh one below */
  }
  cache = freshDB();
  persist();
  return cache;
}

function persist() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (cache) fs.writeFileSync(DATA_FILE, JSON.stringify(cache), "utf8");
  } catch {
    /* read-only environment: the in-memory state still works for this process */
  }
}

function nextId(rows: { id: number }[]): number {
  return rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
}

function toTitle(r: TitleRow): TitleDTO {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    originalName: r.originalName,
    kind: r.kind === "series" ? "series" : "movie",
    year: r.year,
    rating: r.rating,
    runtime: r.runtime,
    seasons: r.seasons,
    genres: r.genres,
    synopsis: r.synopsis,
    tagline: r.tagline,
    director: r.director,
    cast: r.cast,
    quality: r.quality,
    age: r.age,
    featured: r.featured,
    addedAt: r.addedAt,
    art: { style: r.artStyle as ArtStyle, a: r.hueA, b: r.hueB, c: r.hueC, seed: r.seed },
  };
}

export async function getTitles(): Promise<TitleDTO[]> {
  const db = load();
  return [...db.titles].sort((a, b) => (a.addedAt < b.addedAt ? 1 : -1)).map(toTitle);
}

export async function getTitleBySlug(slug: string): Promise<TitleDTO | null> {
  const row = load().titles.find((t) => t.slug === slug);
  return row ? toTitle(row) : null;
}

export async function getEpisodes(titleId: number): Promise<EpisodeDTO[]> {
  return load()
    .episodes.filter((e) => e.titleId === titleId)
    .sort((a, b) => a.season - b.season || a.number - b.number);
}

export async function getProgress(): Promise<ProgressDTO[]> {
  return [...load().progress].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}

export async function getSavedIds(): Promise<number[]> {
  return [...load().saved].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).map((r) => r.titleId);
}

export async function getSettings(): Promise<Settings> {
  const v = (load().settings ?? {}) as Partial<Settings>;
  return { ...DEFAULT_SETTINGS, ...v };
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const db = load();
  const next = { ...(await getSettings()), ...patch };
  db.settings = next as unknown as Record<string, unknown>;
  persist();
  return next;
}

export function toSource(r: SourceRow): SourceDTO {
  return {
    id: r.id,
    name: r.name,
    kind: (r.kind as SourceDTO["kind"]) ?? "local",
    address: r.address,
    status: (r.status as SourceDTO["status"]) ?? "unknown",
    message: r.message,
    enabled: r.enabled,
    lastOkAt: r.lastOkAt,
    lastCheckedAt: r.lastCheckedAt,
  };
}

export async function getSources(): Promise<SourceDTO[]> {
  return [...load().sources].sort((a, b) => a.id - b.id).map(toSource);
}

export async function saveSource(id: number, patch: Partial<Pick<SourceDTO, "name" | "enabled" | "address" | "kind" | "status" | "message">>): Promise<SourceDTO | null> {
  const db = load();
  const row = db.sources.find((s) => s.id === id);
  if (!row) return null;
  Object.assign(row, patch, { lastCheckedAt: new Date().toISOString() });
  if (patch.enabled === true && row.status === "unknown") row.status = "ok";
  persist();
  return toSource(row);
}

export async function addSource(input: { name: string; kind: string; address: string; enabled?: boolean }): Promise<SourceDTO> {
  const db = load();
  const row: SourceRow = {
    id: nextId(db.sources),
    name: input.name,
    kind: input.kind,
    address: input.address,
    status: "unknown",
    message: "",
    enabled: input.enabled ?? true,
    lastOkAt: null,
    lastCheckedAt: new Date().toISOString(),
  };
  db.sources.push(row);
  persist();
  return toSource(row);
}

export async function deleteSource(id: number): Promise<void> {
  const db = load();
  db.sources = db.sources.filter((s) => s.id !== id);
  persist();
}

export async function getSearchHistory(): Promise<string[]> {
  return [...load().searchHistory].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 8).map((r) => r.query);
}

export async function addSearchHistory(query: string): Promise<void> {
  const db = load();
  const existing = db.searchHistory.find((h) => h.query === query);
  if (existing) existing.createdAt = new Date().toISOString();
  else db.searchHistory.push({ id: nextId(db.searchHistory), query, createdAt: new Date().toISOString() });
  persist();
}

export async function clearSearchHistory(): Promise<void> {
  const db = load();
  db.searchHistory = [];
  persist();
}

export async function getUpcoming(daysBack = 3, daysAhead = 45): Promise<EpisodeRow[]> {
  const from = addDays(-daysBack);
  const to = addDays(daysAhead);
  return load()
    .episodes.filter((e) => e.airDate >= from && e.airDate <= to)
    .sort((a, b) => (a.airDate < b.airDate ? -1 : a.airDate > b.airDate ? 1 : a.number - b.number));
}

export async function getEpisodesByIds(ids: number[]): Promise<EpisodeDTO[]> {
  if (ids.length === 0) return [];
  const set = new Set(ids);
  return load().episodes.filter((e) => set.has(e.id));
}

/** Последняя запись прогресса по каждому тайтлу (список уже отсортирован по дате). */
export function latestByTitle(rows: ProgressDTO[]): Map<number, ProgressDTO> {
  const m = new Map<number, ProgressDTO>();
  for (const r of rows) if (!m.has(r.titleId)) m.set(r.titleId, r);
  return m;
}

/* ---------- mutations used by the /api routes ---------- */

export async function toggleSavedId(titleId: number): Promise<boolean> {
  const db = load();
  const idx = db.saved.findIndex((s) => s.titleId === titleId);
  if (idx >= 0) {
    db.saved.splice(idx, 1);
    persist();
    return false;
  }
  db.saved.push({ titleId, createdAt: new Date().toISOString() });
  persist();
  return true;
}

export async function saveProgress(input: { titleId: number; episodeId: number; position: number; duration: number }): Promise<void> {
  const db = load();
  const existing = db.progress.find((p) => p.titleId === input.titleId && p.episodeId === input.episodeId);
  if (existing) {
    existing.position = input.position;
    existing.duration = input.duration;
    existing.updatedAt = new Date().toISOString();
  } else {
    db.progress.push({ ...input, updatedAt: new Date().toISOString() });
  }
  persist();
}

export async function deleteProgress(titleId?: number): Promise<void> {
  const db = load();
  db.progress = titleId ? db.progress.filter((p) => p.titleId !== titleId) : [];
  persist();
}
