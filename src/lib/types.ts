export type ArtStyle = "sun" | "ridge" | "rings" | "city" | "stripes" | "orbit" | "waves";

export type ArtSpec = {
  style: ArtStyle;
  a: number;
  b: number;
  c: number;
  seed: number;
  /** реальные изображения из TMDB (если бэкенд их вернул) */
  poster?: string | null;
  wide?: string | null;
};

export type Kind = "movie" | "series";

export type TitleDTO = {
  id: number;
  /** настоящий id в бэкенде KADR (tmdb:movie:157336, local-title:…) */
  realId?: string;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  slug: string;
  name: string;
  originalName: string | null;
  kind: Kind;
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
  featured: boolean;
  addedAt: string;
  art: ArtSpec;
};

export type EpisodeDTO = {
  id: number;
  /** настоящий id серии в бэкенде */
  backendId?: string;
  titleRef?: string;
  still?: string | null;
  titleName?: string;
  titleId: number;
  season: number;
  number: number;
  name: string;
  runtime: number;
  synopsis: string;
  airDate: string;
  seed: number;
};

export type ProgressDTO = {
  titleId: number;
  backendTitleId?: string;
  backendEpisodeId?: string | null;
  season?: number | null;
  episode?: number | null;
  watched?: boolean;
  itemId?: string;
  episodeId: number;
  position: number;
  duration: number;
  updatedAt: string;
};

export type SourceDTO = {
  id: number;
  name: string;
  kind: "local" | "jellyfin" | "hls";
  address: string;
  status: "ok" | "unavailable" | "unknown";
  message: string;
  enabled: boolean;
  lastOkAt: string | null;
  lastCheckedAt: string | null;
};

export type Settings = {
  theme: "graphite" | "cinema" | "nocturne" | "paper" | "mono";
  density: "comfortable" | "compact";
  reduceMotion: boolean;
  autoplayNext: boolean;
  resume: boolean;
  skipIntro: boolean;
  subtitles: "off" | "ru" | "en";
  subtitleSize: "s" | "m" | "l";
  audio: "ru" | "en" | "orig";
  speed: number;
};

export const DEFAULT_SETTINGS: Settings = {
  theme: "graphite",
  density: "comfortable",
  reduceMotion: false,
  autoplayNext: true,
  resume: true,
  skipIntro: true,
  subtitles: "ru",
  subtitleSize: "m",
  audio: "ru",
  speed: 1,
};

export const THEMES: { id: Settings["theme"]; name: string; note: string }[] = [
  { id: "graphite", name: "Графит", note: "Серебро и лайм" },
  { id: "cinema", name: "Кинозал", note: "Тёплый янтарь" },
  { id: "nocturne", name: "Ноктюрн", note: "Холодный лёд" },
  { id: "paper", name: "Дневной свет", note: "Светлая бумага" },
  { id: "mono", name: "Монохром", note: "Чёрно-белая плёнка" },
];
