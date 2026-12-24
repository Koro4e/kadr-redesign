import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/manrope";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import "./effects.css";
import AppProvider from "@/components/AppProvider";
import Shell from "@/components/Shell";
import { Ambient } from "@/components/Ambient";
import { getSavedIds, getSettings, getTitles } from "@/lib/data";
import { DEFAULT_SETTINGS, type TitleDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "KADR — личный кинозал",
  description: "Домашний медиацентр: фильмы, сериалы, расписание и плеер в одном месте.",
};

export const viewport: Viewport = {
  themeColor: "#08090b",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  let settings = DEFAULT_SETTINGS;
  let titles: TitleDTO[] = [];
  let saved: number[] = [];
  let backdrops: string[] = [];
  try {
    [settings, titles, saved] = await Promise.all([getSettings(), getTitles(), getSavedIds()]);
    backdrops = [...new Set(titles.map((t) => t.art?.wide).filter(Boolean) as string[])].slice(0, 3);
  } catch {
    // БД недоступна — показываем оболочку с настройками по умолчанию
  }

  return (
    <html
      lang="ru"
      data-theme={settings.theme}
      data-density={settings.density}
      data-motion={settings.reduceMotion ? "reduced" : "full"}
      suppressHydrationWarning
    >
      <body>
        <Ambient backdrops={backdrops} />
        <AppProvider initialSettings={settings} titles={titles} initialSaved={saved}>
          <Shell>{children}</Shell>
        </AppProvider>
      </body>
    </html>
  );
}
