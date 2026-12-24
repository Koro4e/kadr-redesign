import "server-only";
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
   KADR v9 redesign · data layer backed by the REAL Rust backend (sc serve).

   Every entity (titles, episodes, progress, saved, calendar, history) is read
   through http://127.0.0.1:8788/api/* — the same server the native KADR app
   uses. Nothing is invented here: if the backend is unreachable the UI shows
   an honest empty state instead of fake films.

   Env: KADR_API_URL (default http://127.0.0.1:8788)
   ========================================================================== */

const API = (process.env.KADR_API_URL || "http://127.0.0.1:8788").replace(/\/+$/, "");

export class BackendError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

type Ru2 = { en?: string | null; ru?: string | null } | string | null | undefined;

function loc(v: Ru2): string {
  if (!v) return "";
  if (typeof v === "string") return v;
  return v.ru || v.en || "";
}

function art(v: { remote?: string | null; local?: string | null } | string | null | undefined): string | null {
  if (!v) return null;
  if (typeof v === "string") return v;
  return v.remote || v.local || null;
}

async function apiGet<T>(path: string, revalidate = 0): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${API}${path}`, {
      headers: { Accept: "application/json" },
      cache: revalidate > 0 ? "force-cache" : "no-store",
      next: revalidate > 0 ? { revalidate } : undefined,
    });
  } catch {
    throw new BackendError("Бэкенд KADR недоступен", 502);
  }
  if (!r.ok) throw new BackendError(`Бэкенд ответил ${r.status}`, r.status === 404 ? 404 : 502);
  return (await r.json()) as T;
}

async function apiSend<T>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${API}${path}`, {
      method,
      headers: { Accept: "application/json", ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new BackendError("Бэкенд KADR недоступен", 502);
  }
  if (!r.ok) throw new BackendError(`Бэкенд ответил ${r.status}`, r.status === 404 ? 404 : 502);
  const t = await r.text();
  try {
    return JSON.parse(t) as T;
  } catch {
    return {} as T;
  }
}

/* ---------- raw backend shapes ---------- */

type RawArtwork = { poster?: { remote?: string | null } | string | null; backdrop?: { remote?: string | null } | string | null } | null;

type RawTitle = {
  id: string;
  kind: string;
  title?: Ru2;
  original_title?: string | null;
  year?: number | null;
  rating?: number | null;
  runtime_minutes?: number | null;
  seasons_count?: number | null;
  genres?: { name?: Ru2 }[] | string[] | null;
  synopsis?: Ru2 | null;
  cast?: { name?: string }[] | string[] | null;
  directors?: { name?: string }[] | null;
  artwork?: RawArtwork | null;
  added_at?: string | null;
  tagline?: string | null;
  external_ids?: { tmdb?: number | null } | null;
};

type RawEpisode = {
  id: string;
  title_id?: string;
  season?: number | null;
  episode?: number | null;
  name?: string | null;
  title?: Ru2 | string | null;
  runtime_minutes?: number | null;
  air_date?: string | null;
  synopsis?: Ru2 | null;
  still?: { remote?: string | null } | string | null;
  overview?: string | null;
};

type RawProgress = {
  item_id?: string;
  title_id: string;
  episode_id?: string | null;
  season?: number | null;
  episode?: number | null;
  position_secs?: number | null;
  duration_secs?: number | null;
  updated_at?: string | null;
  watched?: boolean | null;
};

/* ---------- mapping helpers ---------- */

const ART_STYLES: ArtStyle[] = ["sun", "ridge", "rings", "city", "stripes", "orbit", "waves"];

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function fallbackArt(id: string): TitleDTO["art"] {
  const h = hashStr(id);
  return { style: ART_STYLES[h % ART_STYLES.length], a: h % 360, b: (h >> 3) % 360, c: (h >> 6) % 360, seed: (h % 997) + 1 };
}

/** Бэкенд отдаёт жанры в двух регистрах («драма» и «Драма») — сводим к одному каноническому виду. */
function canonGenre(raw: string): string {
  const s = raw.trim();
  if (!s) return "";
  return s[0].toUpperCase() + s.slice(1);
}

function toTitle(t: RawTitle): TitleDTO {
  const genreSet = new Set<string>();
  for (const g of t.genres ?? []) {
    const s = canonGenre(typeof g === "string" ? g : loc(g?.name));
    if (s) genreSet.add(s);
  }
  const genres: string[] = [...genreSet];
  const cast: string[] = (t.cast ?? []).map((c) => (typeof c === "string" ? c : c?.name || "")).filter(Boolean);
  const directors = (t.directors ?? []).map((d) => d?.name || "").filter(Boolean);
  const name = loc(t.title) || t.original_title || "Без названия";
  const rating = Number.isFinite(t.rating as number) ? Number(t.rating) : 0;
  const year = Number.isFinite(t.year as number) ? Number(t.year) : 0;
  const kind = t.kind === "series" || t.kind === "tv" ? "series" : "movie";
  const synopsis = loc(t.synopsis) || t.tagline || "";
  const poster = art(t.artwork?.poster as never);
  const backdrop = art(t.artwork?.backdrop as never);
  return {
    id: 0,
    realId: t.id,
    slug: t.id,
    name,
    originalName: t.original_title || null,
    kind,
    year: year || new Date().getFullYear(),
    rating: Math.round(rating * 10) / 10,
    runtime: t.runtime_minutes ?? 0,
    seasons: t.seasons_count ?? 0,
    genres,
    synopsis,
    tagline: t.tagline || "",
    director: directors[0] || "",
    cast,
    quality: "1080p",
    age: "16+",
    featured: false,
    addedAt: t.added_at || new Date().toISOString(),
    art: { ...fallbackArt(t.id), poster, wide: backdrop },
    posterUrl: poster,
    backdropUrl: backdrop,
  };
}

/** Real backend title id ↔ numeric surrogate used by the redesign components. */
export function numericKey(s: string): number {
  return hashStr(s);
}

function withNum(t: TitleDTO): TitleDTO {
  return { ...t, id: numericKey(t.realId || t.slug) };
}

function realIdOf(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

function toEpisode(e: RawEpisode): EpisodeDTO {
  const name = e.name || (typeof e.title === "string" ? e.title : loc(e.title as Ru2)) || "Серия";
  const season = e.season ?? 1;
  const number = e.episode ?? 0;
  return {
    id: season * 1000 + number,
    backendId: e.id,
    titleId: 0,
    titleRef: e.title_id || "",
    season,
    number,
    name,
    runtime: e.runtime_minutes ?? 0,
    synopsis: loc(e.synopsis) || e.overview || "",
    airDate: e.air_date || "",
    seed: 1,
    still: art(e.still as never),
  };
}

function toProgress(p: RawProgress): ProgressDTO {
  const tid = p.title_id || p.item_id || "";
  const s = p.season ?? null;
  const n = p.episode ?? null;
  return {
    titleId: numericKey(tid),
    backendTitleId: tid,
    backendEpisodeId: p.episode_id || null,
    episodeId: s != null && n != null ? s * 1000 + n : 0,
    season: s,
    episode: n,
    position: Math.round(p.position_secs ?? 0),
    duration: Math.round(p.duration_secs ?? 0),
    updatedAt: p.updated_at || new Date().toISOString(),
    watched: Boolean(p.watched),
    itemId: p.item_id || "",
  };
}

/* ---------- public API ---------- */

export async function getTitles(): Promise<TitleDTO[]> {
  const j = await apiGet<{ items?: RawTitle[]; total?: number }>("/api/catalog?limit=2000&sort=added_desc");
  return (j.items ?? []).map(toTitle).map(withNum);
}

export async function getTitleBySlug(slug: string): Promise<TitleDTO | null> {
  const id = realIdOf(slug);
  try {
    const j = await apiGet<{ title?: RawTitle }>(`/api/titles/${encodeURIComponent(id)}`);
    if (j.title) return withNum(toTitle(j.title));
  } catch (e) {
    if (!(e instanceof BackendError && e.status === 404)) throw e;
  }
  // `/api/titles/{id}` знает только локальные тайтлы; TMDB-записи берём из каталога целиком.
  if (id.startsWith("tmdb:")) {
    const titles = await getTitles();
    return titles.find((t) => t.realId === id) ?? null;
  }
  return null;
}

export async function getEpisodeRows(slug: string): Promise<EpisodeDTO[]> {
  const id = realIdOf(slug);
  try {
    const j = await apiGet<{ episodes?: RawEpisode[] }>(`/api/titles/${encodeURIComponent(id)}`);
    return (j.episodes ?? []).map(toEpisode).sort((a, b) => a.season - b.season || a.number - b.number);
  } catch (e) {
    if (e instanceof BackendError && e.status === 404) return [];
    throw e;
  }
}

export async function getEpisodes(titleId: number): Promise<EpisodeDTO[]> {
  const titles = await getTitles();
  const t = titles.find((x) => x.id === titleId);
  if (!t) return [];
  return getEpisodeRows(t.slug);
}

export async function getProgress(): Promise<ProgressDTO[]> {
  const j = await apiGet<{ items?: RawProgress[] }>("/api/progress");
  return (j.items ?? []).map(toProgress);
}

export async function getSavedIds(): Promise<number[]> {
  const j = await apiGet<{ ids?: string[] }>("/api/favorites");
  return (j.ids ?? []).map(numericKey);
}

export async function getSettings(): Promise<Settings> {
  try {
    const s = await apiGet<Record<string, unknown>>("/api/settings", 30);
    return mapSettings(s as RawSettings);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

type RawSettings = {
  theme?: string;
  reduced_motion?: boolean;
  density?: string;
  autoplay_next?: boolean;
  resume_from_position?: boolean;
  skip_intro?: boolean;
  subtitles_enabled?: boolean;
  subtitle_size?: string;
  playback_speed?: number;
};

function mapTheme(s: RawSettings): Settings["theme"] {
  const t = (s.theme || "").toLowerCase();
  if (t === "cinema" || t === "premiere") return "cinema";
  if (t === "nocturne" || t === "neon" || t === "blue") return "nocturne";
  if (t === "paper" || t === "light") return "paper";
  if (t === "mono") return "mono";
  return "graphite";
}

function mapSettings(s: RawSettings): Settings {
  const size = s.subtitle_size === "small" ? "s" : s.subtitle_size === "large" ? "l" : "m";
  const subs = s.subtitles_enabled === false ? "off" : "ru";
  return {
    ...DEFAULT_SETTINGS,
    theme: mapTheme(s),
    density: s.density === "compact" ? "compact" : "comfortable",
    reduceMotion: Boolean(s.reduced_motion),
    autoplayNext: s.autoplay_next !== false,
    resume: s.resume_from_position !== false,
    skipIntro: s.skip_intro !== false,
    subtitles: subs,
    subtitleSize: size,
    audio: "ru",
    speed: typeof s.playback_speed === "number" && s.playback_speed > 0 ? s.playback_speed : 1,
  };
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const body: Record<string, unknown> = {};
  if (patch.theme) body.theme = patch.theme;
  if (patch.density) body.density = patch.density;
  if (patch.reduceMotion !== undefined) body.reduced_motion = patch.reduceMotion;
  if (patch.autoplayNext !== undefined) body.autoplay_next = patch.autoplayNext;
  if (patch.resume !== undefined) body.resume_from_position = patch.resume;
  if (patch.skipIntro !== undefined) body.skip_intro = patch.skipIntro;
  if (patch.subtitles !== undefined) body.subtitles_enabled = patch.subtitles !== "off";
  if (patch.subtitleSize) body.subtitle_size = patch.subtitleSize === "s" ? "small" : patch.subtitleSize === "l" ? "large" : "medium";
  if (patch.speed !== undefined) body.playback_speed = patch.speed;
  try {
    await apiSend("PATCH", "/api/settings", body);
  } catch {
    /* backend offline: keep optimistic state in the client */
  }
  return { ...(await getSettings()), ...patch };
}

/* ---------- sources (real backend exposes a single local library) ---------- */

export async function getSources(): Promise<SourceDTO[]> {
  return [
    {
      id: 1,
      name: "Библиотека KADR",
      kind: "local",
      address: "sc serve · 127.0.0.1:8788",
      status: "ok",
      message: "Локальный сервер KADR",
      enabled: true,
      lastOkAt: null,
      lastCheckedAt: new Date().toISOString(),
    },
  ];
}

export async function getSearchHistory(): Promise<string[]> {
  const j = await apiGet<{ items?: string[] }>("/api/search/history");
  return j.items ?? [];
}

export type CalendarEpisode = EpisodeDTO & { titleName?: string; poster?: string | null };

export async function getUpcoming(daysBack = 3, daysAhead = 45): Promise<CalendarEpisode[]> {
  const t = new Date();
  const from = new Date(t.getTime() + daysBack * 86400000).toISOString().slice(0, 10);
  const to = new Date(t.getTime() + daysAhead * 86400000).toISOString().slice(0, 10);
  try {
    const j = await apiGet<{
      items?: {
        air_date?: string;
        title_id?: string;
        season?: number;
        episode?: number;
        episode_name?: string;
        title?: Ru2;
        runtime_minutes?: number;
        overview?: string;
        poster?: string | null;
        still?: string | null;
      }[];
    }>(`/api/calendar?from=${from}&to=${to}`);
    return (j.items ?? []).map((it, i) => {
      const season = it.season ?? 1;
      const number = it.episode ?? 0;
      const titleId = it.title_id || "";
      return {
        id: season * 1000 + number + i * 100000,
        backendId: `${titleId}:s${season}e${number}`,
        titleId: numericKey(titleId),
        titleRef: titleId,
        season,
        number,
        name: it.episode_name || "Серия",
        runtime: it.runtime_minutes ?? 0,
        synopsis: it.overview || "",
        airDate: it.air_date || "",
        seed: 1,
        still: it.still || it.poster || null,
        titleName: loc(it.title),
      };
    });
  } catch {
    return [];
  }
}

/**
 * Серии по числовым id (season*1000+number). Используется главной для полки «Продолжить»:
 * находим тайтлы, у которых прогресс указывает на эти серии, и читаем их эпизоды из бэкенда.
 */
export async function getEpisodesByIds(ids: number[]): Promise<EpisodeDTO[]> {
  if (ids.length === 0) return [];
  const wanted = new Set(ids);
  const [prog, titles] = await Promise.all([getProgress(), getTitles()]);
  const byReal = new Map(titles.map((t) => [t.realId, t]));
  const seriesRefs = new Set<string>();
  for (const p of prog) {
    if (p.backendTitleId && p.episodeId && wanted.has(p.episodeId)) {
      const t = byReal.get(p.backendTitleId);
      if (t?.kind === "series") seriesRefs.add(t.slug);
    }
  }
  const out: EpisodeDTO[] = [];
  for (const slug of seriesRefs) {
    const eps = await getEpisodeRows(slug);
    for (const e of eps) if (wanted.has(e.id)) out.push(e);
  }
  return out;
}

/** Последняя запись прогресса по каждому тайтлу (список уже отсортирован по дате). */
export function latestByTitle(rows: ProgressDTO[]): Map<number, ProgressDTO> {
  const m = new Map<number, ProgressDTO>();
  for (const r of rows) if (!m.has(r.titleId)) m.set(r.titleId, r);
  return m;
}

/* ---------- mutations ---------- */

export async function toggleSavedId(titleId: number): Promise<boolean> {
  // numeric surrogate from the client → real backend id via the catalog
  const titles = await getTitles();
  const t = titles.find((x) => x.id === titleId);
  if (!t?.realId) throw new BackendError("Тайтл не найден в каталоге", 404);
  const j = await apiGet<{ ids?: string[] }>("/api/favorites");
  const has = (j.ids ?? []).includes(t.realId);
  if (has) await apiSend("DELETE", `/api/favorites/${encodeURIComponent(t.realId)}`);
  else await apiSend("PUT", `/api/favorites/${encodeURIComponent(t.realId)}`);
  return !has;
}

/** Progress: PUT /api/progress/{item_id} with title_id/episode metadata. */
export async function saveProgress(input: {
  titleId: number;
  episodeId: number;
  position: number;
  duration: number;
}): Promise<void> {
  const titles = await getTitles();
  const t = titles.find((x) => x.id === input.titleId);
  if (!t?.realId) return;
  let itemId = t.realId;
  let episodeBackendId: string | undefined;
  let season: number | undefined;
  let episodeNo: number | undefined;
  if (t.kind === "series" && input.episodeId) {
    const eps = await getEpisodeRows(t.slug);
    const ep = eps.find((e) => e.id === input.episodeId);
    if (ep) {
      itemId = ep.backendId || ep.id.toString();
      episodeBackendId = ep.backendId;
      season = ep.season;
      episodeNo = ep.number;
    }
  }
  const body: Record<string, unknown> = {
    title_id: t.realId,
    position_secs: input.position,
    duration_secs: input.duration,
  };
  if (episodeBackendId) body.episode_id = episodeBackendId;
  if (season !== undefined) body.season = season;
  if (episodeNo !== undefined) body.episode = episodeNo;
  await apiSend("PUT", `/api/progress/${encodeURIComponent(itemId)}`, body);
}

export async function deleteProgress(byBackendTitleOrItemId: string, all = false): Promise<void> {
  if (all) {
    await apiSend("DELETE", "/api/progress");
    return;
  }
  const titles = await getTitles();
  const t = titles.find((x) => x.realId === byBackendTitleOrItemId);
  if (!t) return;
  if (t.kind === "series") {
    // remove each episode's progress rows
    const eps = await getEpisodeRows(t.slug);
    for (const e of eps) {
      const itemId = e.backendId || "";
      if (itemId) await apiSend("DELETE", `/api/progress/${encodeURIComponent(itemId)}`).catch(() => {});
    }
  }
  if (t.realId) await apiSend("DELETE", `/api/progress/${encodeURIComponent(t.realId)}`).catch(() => {});
}

export async function clearAllProgress(): Promise<void> {
  await apiSend("DELETE", "/api/progress");
}

export async function clearSearchHistory(): Promise<void> {
  try {
    await apiSend("DELETE", "/api/search/history");
  } catch {
    /* ignore */
  }
}
