"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, HardDrive, Loader2, Play, RotateCcw, Server, Globe, X } from "lucide-react";
import { useApp } from "./AppProvider";
import { fmtAgo, fmtTime } from "@/lib/format";
import type { SourceDTO } from "@/lib/types";

const KIND_ICON = { local: HardDrive, jellyfin: Server, hls: Globe } as const;
const KIND_LABEL = { local: "Файлы", jellyfin: "Jellyfin", hls: "HTTPS / HLS" } as const;

export default function SourceSheet({
  sources: initial,
  slug,
  episodeId,
  resumeAt,
  heading,
  onClose,
}: {
  sources: SourceDTO[];
  slug: string;
  episodeId: number;
  resumeAt: number;
  heading: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useApp();
  const [list, setList] = useState(initial);
  const [sel, setSel] = useState<number | null>(() => initial.find((s) => s.enabled && s.status === "ok")?.id ?? null);
  const [checking, setChecking] = useState<number | null>(null);
  const [mode, setMode] = useState<"resume" | "start">(resumeAt > 30 ? "resume" : "start");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, []);

  const recheck = async (id: number) => {
    setChecking(id);
    try {
      const r = await fetch(`/api/sources/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ check: true }),
      });
      if (!r.ok) throw new Error();
      const { item } = (await r.json()) as { item: SourceDTO };
      setList((l) => l.map((s) => (s.id === id ? item : s)));
      if (item.status === "ok") {
        setSel(id);
        toast(`«${item.name}» снова доступен`);
      } else {
        toast(`«${item.name}»: ${item.message.toLowerCase()}`, "error");
      }
    } catch {
      toast("Не удалось проверить источник", "error");
    } finally {
      setChecking(null);
    }
  };

  const play = () => {
    if (sel == null) return;
    const q = new URLSearchParams();
    if (episodeId) q.set("ep", String(episodeId));
    q.set("src", String(sel));
    if (mode === "start") q.set("start", "0");
    router.push(`/watch/${slug}?${q.toString()}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
    }
    if (e.key === "Tab" && ref.current) {
      const f = [...ref.current.querySelectorAll<HTMLElement>("button:not(:disabled), a, input")];
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      className="anim-fade fixed inset-0 z-[80] flex items-end justify-center bg-black/65 backdrop-blur-sm md:items-stretch md:justify-end"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="src-title"
        onKeyDown={onKeyDown}
        className="anim-sheet md:anim-side flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-big border border-line2 bg-surface shadow-[var(--shadow)] md:max-h-none md:w-[460px] md:rounded-none md:rounded-l-big md:border-y-0 md:border-r-0"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line p-6">
          <div className="min-w-0">
            <p className="kicker mb-1.5">Выбор источника</p>
            <h2 id="src-title" className="truncate text-[22px] font-extrabold tracking-tight">
              {heading}
            </h2>
          </div>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Закрыть">
            <X size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5" role="radiogroup" aria-label="Источники">
          {list.map((s, idx) => {
            const Icon = KIND_ICON[s.kind];
            const bad = s.status === "unavailable";
            const disabled = !s.enabled;
            const on = sel === s.id;
            return (
              <div
                key={s.id}
                className={`rounded-card border p-4 transition-colors ${
                  on ? "border-accent bg-accent-soft" : "border-line bg-bg2"
                } ${disabled ? "opacity-50" : ""}`}
              >
                <div className="flex items-start gap-4">
                  <button
                    role="radio"
                    aria-checked={on}
                    aria-label={s.name}
                    disabled={bad || disabled}
                    data-autofocus={idx === 0 ? "" : undefined}
                    onClick={() => setSel(s.id)}
                    className="flex min-w-0 flex-1 items-start gap-4 text-left disabled:cursor-not-allowed"
                  >
                    <span
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-ctl border ${
                        on ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface2 text-fg2"
                      }`}
                    >
                      <Icon size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15.5px] font-bold tracking-tight">{s.name}</span>
                      <span className="mt-0.5 block truncate font-mono text-[11.5px] text-fg3">{s.address}</span>
                      <span
                        className={`mt-2 flex items-center gap-1.5 text-[12.5px] font-semibold ${
                          bad ? "text-danger" : s.status === "ok" ? "text-ok" : "text-fg3"
                        }`}
                      >
                        {checking === s.id ? (
                          <Loader2 size={14} className="spin" />
                        ) : bad ? (
                          <AlertTriangle size={14} />
                        ) : (
                          <CheckCircle2 size={14} />
                        )}
                        {checking === s.id ? "Проверяем…" : disabled ? "Отключён в настройках" : s.message || "Не проверялся"}
                      </span>
                      {s.lastOkAt && (
                        <span className="mt-1 block text-[11.5px] text-fg3" suppressHydrationWarning>Последний успех: {fmtAgo(s.lastOkAt)}</span>
                      )}
                    </span>
                  </button>
                  <span className="tag shrink-0">{KIND_LABEL[s.kind]}</span>
                </div>
                {bad && !disabled && (
                  <button
                    className="btn btn-soft btn-sm mt-3 w-full"
                    onClick={() => recheck(s.id)}
                    disabled={checking === s.id}
                  >
                    <RotateCcw size={15} /> Повторить проверку
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="space-y-4 border-t border-line p-5">
          {resumeAt > 30 && (
            <div className="grid grid-cols-2 gap-1.5 rounded-ctl border border-line bg-bg2 p-1" role="radiogroup" aria-label="С какого места">
              <button
                role="radio"
                aria-checked={mode === "resume"}
                onClick={() => setMode("resume")}
                className={`rounded-[calc(var(--r)*0.45)] px-3 py-2.5 text-[13px] font-bold ${
                  mode === "resume" ? "bg-accent text-accent-fg" : "text-fg2"
                }`}
              >
                Продолжить с {fmtTime(resumeAt)}
              </button>
              <button
                role="radio"
                aria-checked={mode === "start"}
                onClick={() => setMode("start")}
                className={`rounded-[calc(var(--r)*0.45)] px-3 py-2.5 text-[13px] font-bold ${
                  mode === "start" ? "bg-accent text-accent-fg" : "text-fg2"
                }`}
              >
                Начать сначала
              </button>
            </div>
          )}
          <button className="btn btn-primary h-[52px] w-full text-[15.5px]" onClick={play} disabled={sel == null}>
            <Play size={18} className="fill-current" />
            {sel == null ? "Нет доступных источников" : "Смотреть"}
          </button>
        </div>
      </div>
    </div>
  );
}
