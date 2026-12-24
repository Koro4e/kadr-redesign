import Link from "next/link";
import { CalendarDays, Play } from "lucide-react";
import Art from "@/components/Art";
import { dayLabel, diffDays, fmtDate, fmtWeekday, plural } from "@/lib/format";
import { getTitles, getUpcoming } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Расписание — KADR" };

export default async function CalendarPage() {
  const [titles, rows] = await Promise.all([getTitles(), getUpcoming(7, 60)]);
  const byId = new Map(titles.map((t) => [t.id, t]));

  const groups = new Map<string, typeof rows>();
  for (const e of rows) {
    const g = groups.get(e.airDate) ?? [];
    g.push(e);
    groups.set(e.airDate, g);
  }
  const days = [...groups.entries()];
  const upcomingCount = rows.filter((e) => diffDays(e.airDate) >= 0).length;

  return (
    <div className="pt-2">
      <header className="anim-up mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker mb-2">Новые серии</p>
          <h1 className="display text-[clamp(40px,5vw,72px)]">Расписание</h1>
        </div>
        <p className="pb-1 text-[14px] text-fg3">
          Впереди <b className="font-mono text-[22px] font-bold text-fg">{upcomingCount}</b>{" "}
          {plural(upcomingCount, "серия", "серии", "серий")} за 60 дней
        </p>
      </header>

      {days.length === 0 ? (
        <div className="grid place-items-center gap-4 rounded-big border border-dashed border-line2 px-6 py-24 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-card border border-line text-fg3">
            <CalendarDays size={26} />
          </div>
          <h2 className="text-[22px] font-extrabold tracking-tight">В расписании пусто</h2>
          <p className="max-w-md text-[14.5px] text-fg3">Когда у сериалов из библиотеки появятся новые серии, они окажутся здесь.</p>
        </div>
      ) : (
        <ol className="relative space-y-10 border-l border-line pl-6 md:pl-10">
          {days.map(([date, eps]) => {
            const n = diffDays(date);
            const past = n < 0;
            return (
              <li key={date} className="relative">
                <span
                  className={`absolute -left-[31px] top-2 h-3 w-3 rounded-full border-2 md:-left-[47px] ${
                    n === 0 ? "border-accent bg-accent shadow-[0_0_0_5px_var(--accent-soft)]" : past ? "border-line2 bg-bg" : "border-fg3 bg-bg"
                  }`}
                />
                <div className="mb-4 flex flex-wrap items-baseline gap-x-4">
                  <h2 className={`text-[24px] font-extrabold tracking-tight ${n === 0 ? "text-accent" : ""}`}>{dayLabel(date)}</h2>
                  <p className="font-mono text-[12.5px] uppercase tracking-[0.12em] text-fg3">
                    {fmtDate(date)} · {fmtWeekday(date)}
                  </p>
                </div>
                <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                  {eps.map((e) => {
                    const t = byId.get(e.titleId);
                    if (!t) return null;
                    const out = n <= 0;
                    return (
                      <Link
                        key={e.id}
                        href={out ? `/watch/${t.slug}?ep=${e.id}&start=0` : `/title/${t.slug}`}
                        className={`group flex items-center gap-4 rounded-card border border-line bg-surface p-3 transition hover:border-line2 hover:bg-surface2 ${past ? "opacity-75" : ""}`}
                      >
                        <span className="relative aspect-video w-[150px] shrink-0 overflow-hidden rounded-ctl">
                          <Art art={t.art} variant="wide" shift={e.number} />
                          {out && (
                            <span className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                              <span className="grid h-10 w-10 place-items-center rounded-full bg-accent text-accent-fg">
                                <Play size={16} className="ml-0.5 fill-current" />
                              </span>
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`kicker block ${n === 0 ? "!text-accent" : ""}`}>
                            {n === 0 ? "Вышла сегодня" : past ? "Уже вышла" : "Скоро"} · {e.runtime} мин
                          </span>
                          <span className="mt-1 block truncate text-[16px] font-bold tracking-tight">{t.name}</span>
                          <span className="block truncate text-[13px] text-fg3">
                            С{e.season} · Е{e.number} — {e.name}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
