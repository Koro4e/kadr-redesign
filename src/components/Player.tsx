"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  AudioLines,
  Captions,
  Gauge,
  Info,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Art from "./Art";
import { useApp } from "./AppProvider";
import { clamp, fmtTime } from "@/lib/format";
import type { EpisodeDTO, SourceDTO, TitleDTO } from "@/lib/types";

type Menu = "speed" | "subs" | "audio" | "quality" | null;

const SUBS_RU = [
  "— Ты же понимаешь, что назад дороги нет.",
  "— Я понял это ещё утром.",
  "Тише. Кажется, кто-то идёт.",
  "— Нам нужно уходить. Сейчас.",
  "— Подожди. Ты слышишь этот звук?",
  "— Всё это время ответ был рядом.",
  "Не оборачивайся. Просто иди.",
  "— Мы так и не успели попрощаться.",
];
const SUBS_EN = [
  "— You know there’s no way back.",
  "— I figured that out this morning.",
  "Quiet. Someone’s coming.",
  "— We have to leave. Now.",
  "— Wait. Do you hear that?",
  "— The answer was right here all along.",
  "Don’t look back. Just walk.",
  "— We never got to say goodbye.",
];

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const QUALITIES = ["Авто", "2160p", "1080p", "720p"];
const AUDIO = [
  { id: "ru", label: "Русский", note: "дубляж · 5.1" },
  { id: "en", label: "English", note: "original · 5.1" },
  { id: "orig", label: "Оригинал", note: "стерео" },
] as const;

export default function Player({
  title,
  episode,
  prev,
  next,
  startAt,
  source,
}: {
  title: TitleDTO;
  episode: EpisodeDTO | null;
  prev: EpisodeDTO | null;
  next: EpisodeDTO | null;
  startAt: number;
  source: SourceDTO | null;
}) {
  const router = useRouter();
  const { settings, toast } = useApp();
  const duration = (episode?.runtime ?? title.runtime) * 60;
  const start = startAt >= duration * 0.95 ? 0 : Math.min(startAt, duration - 5);

  const sourceBad = !source || !source.enabled || source.status === "unavailable";

  const [time, setTime] = useState(start);
  const [buffered, setBuffered] = useState(start + 30);
  const [playing, setPlaying] = useState(true);
  const [buffering, setBuffering] = useState(!sourceBad);
  const [ended, setEnded] = useState(false);
  const [error, setError] = useState(sourceBad);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(settings.speed || 1);
  const [subs, setSubs] = useState<"off" | "ru" | "en">(settings.subtitles);
  const [audio, setAudio] = useState<(typeof AUDIO)[number]["id"]>(settings.audio);
  const [quality, setQuality] = useState("Авто");
  const [menu, setMenu] = useState<Menu>(null);
  const [visible, setVisible] = useState(true);
  const [info, setInfo] = useState(false);
  const [full, setFull] = useState(false);
  const [hud, setHud] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ k: number; play: boolean } | null>(null);
  const [hover, setHover] = useState<{ x: number; t: number } | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const tRef = useRef(start);
  const bufRef = useRef(start + 30);
  const lastActive = useRef(Date.now());
  const hudTimer = useRef<number | undefined>(undefined);
  const introDone = useRef(start > 80);
  const savedAt = useRef(-1);
  const dragging = useRef(false);

  const backHref = `/title/${title.slug}`;
  const label = episode ? `С${episode.season} · Е${episode.number} — ${episode.name}` : `${title.year} · ${title.genres[0]}`;
  const live = !error && !ended;
  const running = playing && !buffering && live;

  const showHud = useCallback((text: string) => {
    setHud(text);
    window.clearTimeout(hudTimer.current);
    hudTimer.current = window.setTimeout(() => setHud(null), 1300);
  }, []);

  const wake = useCallback(() => {
    lastActive.current = Date.now();
    setVisible(true);
  }, []);

  /* первичная буферизация */
  useEffect(() => {
    if (!buffering || error) return;
    const id = window.setTimeout(() => setBuffering(false), 1000);
    return () => window.clearTimeout(id);
  }, [buffering, error]);

  /* ход воспроизведения */
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const t = Math.min(duration, tRef.current + 0.25 * speed);
      tRef.current = t;
      bufRef.current = Math.min(duration, Math.max(bufRef.current, t) + 0.8 * speed, t + 180);
      setTime(t);
      setBuffered(bufRef.current);
      if (t >= duration) {
        setEnded(true);
        setPlaying(false);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [running, speed, duration]);

  /* автоскрытие панели */
  useEffect(() => {
    const id = window.setInterval(() => {
      if (running && !menu && Date.now() - lastActive.current > 3500) setVisible(false);
    }, 500);
    return () => window.clearInterval(id);
  }, [running, menu]);

  useEffect(() => {
    if (!running) setVisible(true);
  }, [running]);

  /* сохранение прогресса */
  const save = useCallback(
    (final = false) => {
      if (sourceBad) return;
      const pos = Math.round(tRef.current);
      if (!final && pos === savedAt.current) return;
      if (pos < 5 && !final) return;
      savedAt.current = pos;
      fetch("/api/progress", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titleId: title.id, episodeId: episode?.id ?? 0, position: pos, duration }),
      }).catch(() => {});
    },
    [title.id, episode?.id, duration, sourceBad],
  );

  useEffect(() => {
    const id = window.setInterval(() => save(), 5000);
    const onHide = () => document.visibilityState === "hidden" && save();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
      save(true);
    };
  }, [save]);

  useEffect(() => {
    if (ended) save(true);
  }, [ended, save]);

  /* полноэкранный режим */
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else rootRef.current?.requestFullscreen?.().catch(() => {});
  }, []);

  /* управление */
  const seek = useCallback(
    (to: number, quiet = false) => {
      const t = clamp(to, 0, duration);
      const wasEnded = ended;
      tRef.current = t;
      setTime(t);
      if (wasEnded && t < duration) {
        setEnded(false);
        setPlaying(true);
      }
      if (t > bufRef.current || t < bufRef.current - 400) {
        bufRef.current = t;
        setBuffered(t);
        setBuffering(true);
      }
      if (!quiet) wake();
    },
    [duration, ended, wake],
  );

  const toggle = useCallback(() => {
    if (error) return;
    if (ended) {
      seek(0);
      setEnded(false);
      setPlaying(true);
      return;
    }
    setFlash({ k: Date.now(), play: !playing });
    setPlaying(!playing);
    wake();
  }, [ended, error, playing, seek, wake]);

  const skip = useCallback(
    (d: number) => {
      seek(tRef.current + d);
      showHud(d > 0 ? `+${d} с` : `−${Math.abs(d)} с`);
    },
    [seek, showHud],
  );

  const setVol = useCallback(
    (v: number) => {
      const x = clamp(v, 0, 1);
      setVolume(x);
      setMuted(x === 0);
      showHud(`Громкость ${Math.round(x * 100)}%`);
    },
    [showHud],
  );

  const goNext = useCallback(() => {
    if (!next) return;
    router.push(`/watch/${title.slug}?ep=${next.id}${source ? `&src=${source.id}` : ""}&start=0`);
  }, [next, router, title.slug, source]);

  const goPrev = useCallback(() => {
    if (!prev) return;
    router.push(`/watch/${title.slug}?ep=${prev.id}${source ? `&src=${source.id}` : ""}&start=0`);
  }, [prev, router, title.slug, source]);

  const cycleSubs = useCallback(() => {
    setSubs((s) => {
      const n = s === "off" ? "ru" : s === "ru" ? "en" : "off";
      showHud(`Субтитры: ${n === "off" ? "выкл." : n === "ru" ? "русские" : "английские"}`);
      return n;
    });
  }, [showHud]);

  /* заставка */
  const inIntro = !!episode && time >= 20 && time < 80 && !error;
  useEffect(() => {
    if (inIntro && settings.skipIntro && !introDone.current) {
      introDone.current = true;
      seek(80, true);
      showHud("Заставка пропущена");
    }
  }, [inIntro, settings.skipIntro, seek, showHud]);

  /* следующая серия */
  const nearEnd = !!next && duration - time <= 30 && !ended && !error;
  useEffect(() => {
    if (!ended || !next || !settings.autoplayNext) {
      setCountdown(null);
      return;
    }
    setCountdown(8);
    const id = window.setInterval(() => {
      setCountdown((c) => {
        if (c === null) return null;
        if (c <= 1) {
          window.clearInterval(id);
          goNext();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [ended, next, settings.autoplayNext, goNext]);

  /* клавиатура */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      const onControl = tag === "BUTTON" || tag === "A" || tag === "SELECT";
      const onRange = tag === "INPUT" || el?.getAttribute("role") === "slider";
      if ((e.key === " " || e.key === "Enter") && onControl) return;
      if (e.key === " " && onRange) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      let handled = true;
      switch (e.key) {
        case " ":
        case "k":
        case "K":
        case "Enter":
          toggle();
          break;
        case "ArrowLeft":
          if (onRange) return;
          skip(e.shiftKey ? -30 : -10);
          break;
        case "j":
        case "J":
          skip(-10);
          break;
        case "ArrowRight":
          if (onRange) return;
          skip(e.shiftKey ? 30 : 10);
          break;
        case "l":
        case "L":
          skip(10);
          break;
        case "ArrowUp":
          if (onRange) return;
          setVol(volume + 0.05);
          break;
        case "ArrowDown":
          if (onRange) return;
          setVol(volume - 0.05);
          break;
        case "m":
        case "M":
          setMuted((m) => {
            showHud(m ? "Звук включён" : "Звук выключен");
            return !m;
          });
          break;
        case "f":
        case "F":
          toggleFull();
          break;
        case "c":
        case "C":
          cycleSubs();
          break;
        case "n":
        case "N":
          goNext();
          break;
        case "p":
        case "P":
          goPrev();
          break;
        case "i":
        case "I":
          setInfo((v) => !v);
          break;
        case "Escape":
          if (menu) setMenu(null);
          else if (document.fullscreenElement) document.exitFullscreen?.();
          else router.push(backHref);
          break;
        default:
          handled = false;
      }
      if (handled) {
        e.preventDefault();
        wake();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, skip, setVol, volume, toggleFull, cycleSubs, goNext, goPrev, menu, router, backHref, wake, showHud]);

  /* закрытие меню кликом снаружи */
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest("[data-menu-zone]")) setMenu(null);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [menu]);

  /* таймлайн */
  const timeAt = (clientX: number) => {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r) return 0;
    return clamp((clientX - r.left) / r.width, 0, 1) * duration;
  };

  const retrySource = async () => {
    if (!source) return;
    setChecking(true);
    try {
      const r = await fetch(`/api/sources/${source.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ check: true }),
      });
      const { item } = (await r.json()) as { item: SourceDTO };
      if (item.status === "ok") {
        toast("Источник снова доступен");
        router.refresh();
      } else {
        toast(`Источник недоступен: ${item.message.toLowerCase()}`, "error");
      }
    } catch {
      toast("Не удалось проверить источник", "error");
    } finally {
      setChecking(false);
    }
  };

  const scene = Math.floor(time / 120);
  const subLines = subs === "ru" ? SUBS_RU : SUBS_EN;
  const subIdx = Math.floor(time / 6);
  const subVisible = subs !== "off" && live && !buffering && time % 6 < 4.4 && time > 3;
  const subText = subLines[subIdx % subLines.length];
  const subSize = settings.subtitleSize === "s" ? "text-[clamp(15px,1.6vw,22px)]" : settings.subtitleSize === "l" ? "text-[clamp(22px,2.8vw,40px)]" : "text-[clamp(18px,2.1vw,30px)]";

  const VolIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const effVol = muted ? 0 : volume;
  const phaseText = error ? "Ошибка" : ended ? "Конец" : buffering ? "Буферизация" : playing ? "Воспроизведение" : "Пауза";
  const showUi = visible || !running;

  const bitrate = useMemo(() => (quality === "720p" ? 4.2 : quality === "1080p" ? 9.6 : title.quality.includes("4K") ? 24.5 : 9.6), [quality, title.quality]);

  return (
    <div
      ref={rootRef}
      className={`player-root fixed inset-0 select-none overflow-hidden bg-black text-white ${showUi ? "" : "cursor-none"}`}
      onPointerMove={wake}
      onPointerDown={wake}
    >
      {/* Кадр */}
      <div key={scene} className="anim-fade absolute inset-0">
        <Art art={title.art} variant="wide" shift={(episode?.number ?? 0) + scene} />
      </div>
      <div className={`absolute inset-0 transition-colors duration-300 ${!playing || buffering || ended ? "bg-black/35" : "bg-black/0"}`} />

      {/* Зона клика */}
      <button
        className="absolute inset-0 h-full w-full cursor-default focus-visible:outline-none"
        aria-label={playing ? "Пауза" : "Воспроизвести"}
        tabIndex={-1}
        onClick={() => (visible || !running ? toggle() : wake())}
        onDoubleClick={toggleFull}
      />

      <p className="sr-only" role="status" aria-live="polite">
        {phaseText}
      </p>

      {/* Состояние: буферизация / вспышка / HUD */}
      {buffering && !error && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="grid place-items-center gap-3">
            <Loader2 size={52} className="spin" strokeWidth={1.5} />
            <span className="font-mono text-[11.5px] uppercase tracking-[0.2em] text-white/80">Буферизация…</span>
          </div>
        </div>
      )}
      {flash && !buffering && !ended && (
        <div key={flash.k} className="anim-flash pointer-events-none absolute inset-0 grid place-items-center">
          <span className="grid h-24 w-24 place-items-center rounded-full bg-black/55 backdrop-blur-md">
            {flash.play ? <Play size={40} className="ml-1 fill-white" /> : <Pause size={40} className="fill-white" />}
          </span>
        </div>
      )}
      {hud && (
        <div className="anim-fade pointer-events-none absolute left-1/2 top-24 -translate-x-1/2 rounded-ctl bg-black/70 px-5 py-2.5 font-mono text-[14px] tracking-wide backdrop-blur-md" role="status">
          {hud}
        </div>
      )}

      {/* Субтитры */}
      {subVisible && (
        <div
          className={`pointer-events-none absolute inset-x-0 flex justify-center px-6 text-center transition-[bottom] duration-300 ${
            showUi ? "bottom-[190px] md:bottom-[170px]" : "bottom-14"
          }`}
        >
          <span
            className={`max-w-[900px] rounded-[10px] bg-black/65 px-4 py-1.5 font-semibold leading-snug ${subSize}`}
            style={{ textShadow: "0 2px 8px rgba(0,0,0,.8)" }}
          >
            {subText}
          </span>
        </div>
      )}

      {/* Пропуск заставки / следующая серия */}
      {inIntro && !settings.skipIntro && (
        <button
          onClick={() => {
            seek(80);
            introDone.current = true;
            showHud("Заставка пропущена");
          }}
          className={`btn btn-glass absolute right-6 transition-[bottom] duration-300 md:right-10 ${showUi ? "bottom-[200px] md:bottom-[180px]" : "bottom-14"}`}
        >
          Пропустить заставку <SkipForward size={16} />
        </button>
      )}
      {nearEnd && next && (
        <div className={`anim-sheet absolute right-6 flex max-w-[340px] items-center gap-4 rounded-card border border-white/20 bg-black/75 p-3 backdrop-blur-xl transition-[bottom] duration-300 md:right-10 ${showUi ? "bottom-[200px] md:bottom-[180px]" : "bottom-14"}`}>
          <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-ctl">
            <Art art={title.art} variant="wide" shift={next.number + 4} />
          </div>
          <div className="min-w-0">
            <p className="kicker !text-white/60">Далее · Серия {next.number}</p>
            <p className="truncate text-[14px] font-bold">{next.name}</p>
            <button className="mt-1 text-[12.5px] font-bold text-accent hover:underline" onClick={goNext}>
              Смотреть сейчас
            </button>
          </div>
        </div>
      )}

      {/* Верхняя панель */}
      <div
        className={`player-scrim-top absolute inset-x-0 top-0 flex items-start gap-4 p-4 pb-16 transition-opacity duration-300 md:p-6 md:pb-20 ${showUi ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <Link href={backHref} className="btn btn-glass btn-icon" aria-label="Назад к описанию">
          <ArrowLeft size={20} />
        </Link>
        <div className="min-w-0 flex-1 pt-0.5">
          <h1 className="truncate text-[clamp(18px,2vw,26px)] font-extrabold tracking-tight">{title.name}</h1>
          <p className="truncate text-[13.5px] text-white/70">{label}</p>
        </div>
        {source && (
          <span className="tag tag-on-art mt-2 hidden max-w-[260px] truncate md:inline-flex">{source.name}</span>
        )}
        <button
          className="btn btn-glass btn-icon"
          onClick={() => setInfo((v) => !v)}
          aria-pressed={info}
          aria-label="Информация о воспроизведении"
        >
          <Info size={19} />
        </button>
      </div>

      {info && (
        <div className="anim-side absolute right-4 top-20 w-[300px] rounded-card border border-white/15 bg-black/80 p-5 font-mono text-[12px] backdrop-blur-xl md:right-6" role="dialog" aria-label="Диагностика">
          <div className="mb-3 flex items-center justify-between">
            <span className="kicker !text-white/60">Диагностика</span>
            <button onClick={() => setInfo(false)} aria-label="Закрыть" className="text-white/60 hover:text-white">
              <X size={15} />
            </button>
          </div>
          <dl className="space-y-1.5">
            <Row k="Состояние" v={phaseText} />
            <Row k="Источник" v={source?.name ?? "—"} />
            <Row k="Качество" v={quality === "Авто" ? `Авто · ${title.quality}` : quality} />
            <Row k="Битрейт" v={`${bitrate.toFixed(1)} Мбит/с`} />
            <Row k="Буфер" v={`${Math.max(0, Math.round(buffered - time))} с`} />
            <Row k="Скорость" v={`${speed}×`} />
            <Row k="Звук" v={AUDIO.find((a) => a.id === audio)?.label ?? ""} />
          </dl>
          <p className="mt-4 border-t border-white/15 pt-3 font-sans text-[11.5px] leading-relaxed text-white/55">
            Демо-режим: видеофайл не подключён, ход воспроизведения симулируется. Прогресс сохраняется по-настоящему.
          </p>
        </div>
      )}

      {/* Нижняя панель */}
      {!error && (
        <div
          className={`player-scrim-bottom absolute inset-x-0 bottom-0 px-4 pb-4 pt-24 transition-opacity duration-300 md:px-8 md:pb-6 ${showUi ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          {/* Таймлайн */}
          <div className="mb-2 flex items-center gap-4">
            <span className="w-[58px] text-right font-mono text-[13px] tabular-nums">{fmtTime(time)}</span>
            <div
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label="Позиция воспроизведения"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(time)}
              aria-valuetext={`${fmtTime(time)} из ${fmtTime(duration)}`}
              className="group relative flex h-8 flex-1 cursor-pointer items-center touch-none"
              onPointerDown={(e) => {
                dragging.current = true;
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                seek(timeAt(e.clientX));
              }}
              onPointerMove={(e) => {
                const t = timeAt(e.clientX);
                const r = trackRef.current!.getBoundingClientRect();
                setHover({ x: e.clientX - r.left, t });
                if (dragging.current) seek(t, true);
              }}
              onPointerUp={() => (dragging.current = false)}
              onPointerLeave={() => !dragging.current && setHover(null)}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  e.stopPropagation();
                  skip(-5);
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  e.stopPropagation();
                  skip(5);
                } else if (e.key === "Home") seek(0);
                else if (e.key === "End") seek(duration - 1);
              }}
            >
              <div className="relative h-[5px] w-full overflow-hidden rounded-full bg-white/25 transition-all group-hover:h-[8px] group-focus-visible:h-[8px]">
                <div className="absolute inset-y-0 left-0 bg-white/30" style={{ width: `${(buffered / duration) * 100}%` }} />
                {episode && (
                  <div className="absolute inset-y-0 bg-white/20" style={{ left: `${(20 / duration) * 100}%`, width: `${(60 / duration) * 100}%` }} />
                )}
                <div className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${(time / duration) * 100}%` }} />
              </div>
              <div
                className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_4px_rgba(0,0,0,0.3)] transition-transform group-hover:scale-110"
                style={{ left: `${(time / duration) * 100}%` }}
              />
              {hover && (
                <div
                  className="pointer-events-none absolute bottom-9 -translate-x-1/2"
                  style={{ left: clamp(hover.x, 80, (trackRef.current?.clientWidth ?? 400) - 80) }}
                >
                  <div className="relative h-[90px] w-[160px] overflow-hidden rounded-ctl border border-white/30 shadow-xl">
                    <Art art={title.art} variant="wide" shift={(episode?.number ?? 0) + Math.floor(hover.t / 120)} />
                  </div>
                  <p className="mt-1.5 text-center font-mono text-[12.5px] tabular-nums">{fmtTime(hover.t)}</p>
                </div>
              )}
            </div>
            <span className="w-[58px] font-mono text-[13px] tabular-nums text-white/70">−{fmtTime(duration - time)}</span>
          </div>

          {/* Кнопки */}
          <div className="flex items-center justify-between gap-2" data-menu-zone>
            <div className="flex items-center gap-1">
              {prev && (
                <button className="p-btn" onClick={goPrev} aria-label="Предыдущая серия">
                  <SkipBack size={20} className="fill-white" />
                </button>
              )}
              <button className="p-btn" onClick={() => skip(-10)} aria-label="Назад на 10 секунд">
                <RotateCcw size={21} />
              </button>
              <button className="p-btn !h-12 !w-12 bg-white !text-black hover:!bg-white/85" onClick={toggle} aria-label={ended ? "Смотреть снова" : playing ? "Пауза" : "Воспроизвести"}>
                {ended ? <RotateCcw size={22} /> : playing ? <Pause size={22} className="fill-black" /> : <Play size={22} className="ml-0.5 fill-black" />}
              </button>
              <button className="p-btn" onClick={() => skip(10)} aria-label="Вперёд на 10 секунд">
                <RotateCw size={21} />
              </button>
              {next && (
                <button className="p-btn" onClick={goNext} aria-label="Следующая серия">
                  <SkipForward size={20} className="fill-white" />
                </button>
              )}
              <div className="group/vol ml-1 flex items-center">
                <button className="p-btn" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Включить звук" : "Выключить звук"}>
                  <VolIcon size={21} />
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(effVol * 100)}
                  onChange={(e) => {
                    const v = Number(e.target.value) / 100;
                    setVolume(v);
                    setMuted(v === 0);
                  }}
                  aria-label="Громкость"
                  className="rng w-0 opacity-0 transition-all duration-200 focus-visible:w-24 focus-visible:opacity-100 group-hover/vol:w-24 group-hover/vol:opacity-100 group-focus-within/vol:w-24 group-focus-within/vol:opacity-100"
                  style={{ ["--v" as string]: `${effVol * 100}%` }}
                />
              </div>
            </div>

            <div className="relative flex items-center gap-1">
              <MenuBtn icon={Gauge} label={`Скорость: ${speed}×`} text={speed !== 1 ? `${speed}×` : undefined} active={menu === "speed"} onClick={() => setMenu(menu === "speed" ? null : "speed")} />
              <MenuBtn icon={Captions} label="Субтитры" text={subs === "off" ? undefined : subs.toUpperCase()} active={menu === "subs"} onClick={() => setMenu(menu === "subs" ? null : "subs")} />
              <MenuBtn icon={AudioLines} label="Звуковая дорожка" active={menu === "audio"} onClick={() => setMenu(menu === "audio" ? null : "audio")} />
              <MenuBtn icon={SlidersHorizontal} label={`Качество: ${quality}`} active={menu === "quality"} onClick={() => setMenu(menu === "quality" ? null : "quality")} />
              <button className="p-btn" onClick={toggleFull} aria-label={full ? "Выйти из полноэкранного режима" : "На весь экран"}>
                {full ? <Minimize size={21} /> : <Maximize size={21} />}
              </button>

              {menu && (
                <div className="p-menu anim-sheet absolute bottom-[58px] right-0 w-[250px] p-1.5" role="menu">
                  {menu === "speed" &&
                    SPEEDS.map((s) => (
                      <button key={s} role="menuitemradio" aria-checked={speed === s} onClick={() => { setSpeed(s); setMenu(null); showHud(`Скорость ${s}×`); }}>
                        {s === 1 ? "Обычная" : `${s}×`}
                      </button>
                    ))}
                  {menu === "subs" && (
                    <>
                      {(["off", "ru", "en"] as const).map((s) => (
                        <button key={s} role="menuitemradio" aria-checked={subs === s} onClick={() => { setSubs(s); setMenu(null); }}>
                          {s === "off" ? "Выключены" : s === "ru" ? "Русские" : "English"}
                        </button>
                      ))}
                      <p className="px-3 pb-2 pt-2 text-[11.5px] leading-snug text-white/50">Размер текста — в настройках.</p>
                    </>
                  )}
                  {menu === "audio" &&
                    AUDIO.map((a) => (
                      <button key={a.id} role="menuitemradio" aria-checked={audio === a.id} onClick={() => { setAudio(a.id); setMenu(null); showHud(`Звук: ${a.label}`); }}>
                        <span>{a.label}</span>
                        <span className="font-mono text-[11px] text-white/45">{a.note}</span>
                      </button>
                    ))}
                  {menu === "quality" &&
                    QUALITIES.map((q) => (
                      <button key={q} role="menuitemradio" aria-checked={quality === q} onClick={() => { setQuality(q); setMenu(null); showHud(`Качество: ${q}`); }}>
                        {q}
                        {q === "Авто" && <span className="font-mono text-[11px] text-white/45">{title.quality}</span>}
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Конец */}
      {ended && !error && (
        <div className="anim-fade absolute inset-0 grid place-items-center bg-black/60 p-6 backdrop-blur-sm">
          <div className="max-w-[460px] text-center">
            <p className="kicker !text-white/60">{next ? "Серия закончилась" : "Просмотр завершён"}</p>
            <h2 className="display mt-3 text-[clamp(28px,4vw,48px)]">{next ? next.name : title.name}</h2>
            {next && (
              <p className="mt-2 text-[14px] text-white/70">
                Серия {next.number}
                {countdown !== null && countdown > 0 ? ` · автозапуск через ${countdown} с` : ""}
              </p>
            )}
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              {next && (
                <button className="btn btn-primary h-[50px]" onClick={goNext}>
                  <Play size={17} className="fill-current" /> Смотреть сейчас
                </button>
              )}
              <button className="btn btn-glass h-[50px]" onClick={toggle}>
                <RotateCcw size={17} /> Сначала
              </button>
              <Link href={backHref} className="btn btn-glass h-[50px]">
                К описанию
              </Link>
            </div>
            {countdown !== null && countdown > 0 && (
              <button className="mt-4 text-[13px] font-semibold text-white/60 hover:text-white" onClick={() => setCountdown(null)}>
                Отменить автозапуск
              </button>
            )}
          </div>
        </div>
      )}

      {/* Ошибка источника */}
      {error && (
        <div className="absolute inset-0 grid place-items-center bg-black/80 p-6 backdrop-blur-md" role="alert">
          <div className="anim-sheet w-full max-w-[480px] rounded-big border border-white/15 bg-[#101114] p-8 text-center">
            <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-card border border-danger/40 bg-danger/10 text-danger">
              <AlertTriangle size={28} />
            </div>
            <h2 className="text-[24px] font-extrabold tracking-tight">Не удалось начать просмотр</h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-white/65">
              {!source
                ? "Источник не выбран или был удалён. Выберите другой на странице тайтла."
                : !source.enabled
                  ? `Источник «${source.name}» отключён в настройках.`
                  : `Источник «${source.name}» сейчас недоступен: ${source.message.toLowerCase() || "нет ответа"}. Позиция сохранена — вы продолжите с того же места.`}
            </p>
            <div className="mt-7 flex flex-col gap-3">
              {source && source.enabled && (
                <button className="btn btn-primary h-[50px]" onClick={retrySource} disabled={checking}>
                  {checking ? <Loader2 size={17} className="spin" /> : <RotateCcw size={17} />} Повторить
                </button>
              )}
              <Link href={backHref} className="btn btn-glass h-[50px]">
                Выбрать другой источник
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-white/50">{k}</dt>
      <dd className="truncate text-right">{v}</dd>
    </div>
  );
}

function MenuBtn({
  icon: Icon,
  label,
  text,
  active,
  onClick,
}: {
  icon: typeof Gauge;
  label: string;
  text?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button className={`p-btn ${active ? "bg-white/20" : ""} ${text ? "!w-auto gap-1.5 px-3" : ""}`} onClick={onClick} aria-label={label} aria-haspopup="menu" aria-expanded={active}>
      <Icon size={21} />
      {text && <span className="font-mono text-[11.5px] font-bold">{text}</span>}
    </button>
  );
}
