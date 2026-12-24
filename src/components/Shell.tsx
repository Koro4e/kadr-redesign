"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import {
  CalendarDays,
  Clapperboard,
  Home,
  Library,
  Palette,
  Search,
  Settings as SettingsIcon,
  Tv,
} from "lucide-react";
import { useApp } from "./AppProvider";
import SearchPalette from "./SearchPalette";
import { THEMES } from "@/lib/types";

const NAV = [
  { href: "/", label: "Главная", icon: Home },
  { href: "/movies", label: "Фильмы", icon: Clapperboard },
  { href: "/series", label: "Сериалы", icon: Tv },
  { href: "/library", label: "Медиатека", icon: Library },
  { href: "/calendar", label: "Расписание", icon: CalendarDays },
  { href: "/settings", label: "Настройки", icon: SettingsIcon },
];

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { settings, setSettings, openPalette, paletteOpen } = useApp();
  const bare = path.startsWith("/watch");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        openPalette();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openPalette]);

  const cycleTheme = () => {
    const i = THEMES.findIndex((t) => t.id === settings.theme);
    const next = THEMES[(i + 1) % THEMES.length];
    setSettings({ theme: next.id }, true);
  };

  if (bare) {
    return (
      <>
        {children}
        {paletteOpen && <SearchPalette />}
      </>
    );
  }

  const themeName = THEMES.find((t) => t.id === settings.theme)?.name;

  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-ctl focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-fg"
      >
        К содержимому
      </a>

      {/* Боковая капсула */}
      <aside className="group/side fixed bottom-4 left-4 top-4 z-40 hidden w-[72px] flex-col overflow-hidden rounded-big border border-line bg-glass py-4 shadow-[var(--shadow)] backdrop-blur-2xl transition-[width] duration-300 ease-[var(--ease)] focus-within:w-[232px] hover:w-[232px] md:flex">
        <Link href="/" aria-label="KADR — на главную" className="mx-3 mb-5 flex h-12 items-center gap-3 rounded-ctl px-[9px]">
          <span className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[calc(var(--r)*0.4)] bg-accent text-[17px] font-black leading-none text-accent-fg">
            К
          </span>
          <span className="whitespace-nowrap text-[17px] font-black tracking-[0.18em] opacity-0 transition-opacity group-focus-within/side:opacity-100 group-hover/side:opacity-100">
            KADR
          </span>
        </Link>

        <nav aria-label="Основная навигация" className="flex flex-1 flex-col gap-1 px-3">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(path, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-12 items-center gap-3.5 rounded-ctl px-[13px] text-[14.5px] font-semibold transition-colors ${
                  active ? "bg-accent text-accent-fg" : "text-fg2 hover:bg-surface2 hover:text-fg"
                }`}
              >
                <Icon size={20} className="shrink-0" strokeWidth={active ? 2.4 : 2} />
                <span className="whitespace-nowrap opacity-0 transition-opacity group-focus-within/side:opacity-100 group-hover/side:opacity-100">
                  {label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="mx-3 mt-3 flex h-11 items-center gap-3 overflow-hidden rounded-ctl border border-line px-[18px] text-[12px] text-fg3">
          <span className="h-2 w-2 shrink-0 rounded-full bg-ok shadow-[0_0_0_3px_color-mix(in_srgb,var(--ok)_25%,transparent)]" />
          <span className="whitespace-nowrap font-mono uppercase tracking-wider opacity-0 transition-opacity group-focus-within/side:opacity-100 group-hover/side:opacity-100">
            Локально
          </span>
        </div>
      </aside>

      <div className="md:pl-[104px]">
        {/* Верхняя панель */}
        <header className="sticky top-0 z-30 border-b border-transparent bg-gradient-to-b from-bg via-bg/85 to-transparent">
          <div className="mx-auto flex h-[72px] max-w-[1680px] items-center gap-3 px-4 md:px-8">
            <Link href="/" className="flex items-center gap-2.5 md:hidden" aria-label="KADR">
              <span className="grid h-8 w-8 place-items-center rounded-[calc(var(--r)*0.4)] bg-accent text-lg font-black text-accent-fg">
                К
              </span>
            </Link>

            <button
              onClick={openPalette}
              className="group flex h-12 min-w-0 flex-1 items-center gap-3 rounded-ctl border border-line bg-surface px-4 text-left text-[14.5px] text-fg3 transition-colors hover:border-line2 md:max-w-[520px] md:flex-none md:basis-[520px]"
              aria-label="Открыть поиск"
            >
              <Search size={18} className="shrink-0" />
              <span className="min-w-0 flex-1 truncate">Фильм, сериал, жанр или актёр</span>
              <span className="kbd hidden md:grid">/</span>
            </button>

            <div className="ml-auto flex items-center gap-1.5">
              <button
                onClick={cycleTheme}
                className="btn btn-ghost btn-sm gap-2"
                aria-label={`Сменить тему. Сейчас: ${themeName}`}
                title={`Тема: ${themeName}`}
              >
                <Palette size={17} />
                <span className="hidden lg:inline">{themeName}</span>
              </button>
            </div>
          </div>
        </header>

        <main id="content" className="mx-auto max-w-[1680px] px-4 pb-32 md:px-8 md:pb-20">
          {children}
        </main>
      </div>

      {/* Мобильная навигация */}
      <nav
        aria-label="Основная навигация"
        className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-big border border-line bg-glass p-1.5 shadow-[var(--shadow)] backdrop-blur-2xl md:hidden"
      >
        {[NAV[0], NAV[1], NAV[2], NAV[3], NAV[5]].map(({ href, label, icon: Icon }) => {
          const active = isActive(path, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-ctl py-2 text-[10.5px] font-bold ${
                active ? "bg-accent text-accent-fg" : "text-fg2"
              }`}
            >
              <Icon size={19} />
              {label}
            </Link>
          );
        })}
      </nav>

      {paletteOpen && <SearchPalette />}
    </>
  );
}
