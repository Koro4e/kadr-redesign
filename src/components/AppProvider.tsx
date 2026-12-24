"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertTriangle, Info } from "lucide-react";
import type { Settings, TitleDTO } from "@/lib/types";

type ToastKind = "ok" | "error" | "info";
type ToastItem = { id: number; text: string; kind: ToastKind };

type Ctx = {
  settings: Settings;
  setSettings: (patch: Partial<Settings>, silent?: boolean) => void;
  titles: TitleDTO[];
  saved: Set<number>;
  toggleSaved: (id: number) => Promise<void>;
  toast: (text: string, kind?: ToastKind) => void;
  paletteOpen: boolean;
  openPalette: () => void;
  closePalette: () => void;
};

const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp must be used inside AppProvider");
  return c;
}

export function applySettingsToDom(s: Settings) {
  const el = document.documentElement;
  el.dataset.theme = s.theme;
  el.dataset.density = s.density;
  el.dataset.motion = s.reduceMotion ? "reduced" : "full";
}

export default function AppProvider({
  children,
  initialSettings,
  titles,
  initialSaved,
}: {
  children: ReactNode;
  initialSettings: Settings;
  titles: TitleDTO[];
  initialSaved: number[];
}) {
  const router = useRouter();
  const [settings, setSettingsState] = useState<Settings>(initialSettings);
  const [saved, setSaved] = useState<Set<number>>(() => new Set(initialSaved));
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const toastId = useRef(0);

  useEffect(() => {
    applySettingsToDom(settings);
  }, [settings]);

  useEffect(() => {
    setSaved(new Set(initialSaved));
  }, [initialSaved]);

  const toast = useCallback((text: string, kind: ToastKind = "ok") => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const setSettings = useCallback(
    (patch: Partial<Settings>, silent = false) => {
      setSettingsState((prev) => ({ ...prev, ...patch }));
      fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      })
        .then((r) => {
          if (!r.ok) throw new Error();
          if (!silent) toast("Сохранено");
        })
        .catch(() => toast("Не удалось сохранить настройки", "error"));
    },
    [toast],
  );

  const toggleSaved = useCallback(
    async (id: number) => {
      const was = saved.has(id);
      setSaved((prev) => {
        const n = new Set(prev);
        if (was) n.delete(id);
        else n.add(id);
        return n;
      });
      try {
        const res = await fetch("/api/saved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ titleId: id }),
        });
        if (!res.ok) throw new Error();
        toast(was ? "Убрано из медиатеки" : "Добавлено в медиатеку", "ok");
        router.refresh();
      } catch {
        setSaved((prev) => {
          const n = new Set(prev);
          if (was) n.add(id);
          else n.delete(id);
          return n;
        });
        toast("Не получилось обновить медиатеку", "error");
      }
    },
    [saved, toast, router],
  );

  const value = useMemo<Ctx>(
    () => ({
      settings,
      setSettings,
      titles,
      saved,
      toggleSaved,
      toast,
      paletteOpen,
      openPalette: () => setPaletteOpen(true),
      closePalette: () => setPaletteOpen(false),
    }),
    [settings, setSettings, titles, saved, toggleSaved, toast, paletteOpen],
  );

  return (
    <AppCtx.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed bottom-24 left-1/2 z-[100] flex -translate-x-1/2 flex-col items-center gap-2 md:bottom-8"
        role="status"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="anim-sheet pointer-events-auto flex items-center gap-2.5 rounded-ctl border border-line2 bg-glass px-4 py-3 text-[13.5px] font-semibold text-fg shadow-2xl backdrop-blur-xl"
          >
            {t.kind === "ok" && <CheckCircle2 size={17} className="text-accent" />}
            {t.kind === "error" && <AlertTriangle size={17} className="text-danger" />}
            {t.kind === "info" && <Info size={17} className="text-fg2" />}
            {t.text}
          </div>
        ))}
      </div>
    </AppCtx.Provider>
  );
}
