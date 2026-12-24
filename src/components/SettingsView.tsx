"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Globe, HardDrive, Loader2, Plus, Server, Trash2 } from "lucide-react";
import Art from "./Art";
import { useApp } from "./AppProvider";
import { fmtAgo } from "@/lib/format";
import { THEMES, type Settings, type SourceDTO } from "@/lib/types";

const SECTIONS = [
  ["look", "Внешний вид"],
  ["playback", "Воспроизведение"],
  ["audio", "Звук и субтитры"],
  ["sources", "Источники"],
  ["data", "Данные"],
  ["keys", "Горячие клавиши"],
] as const;

export default function SettingsView({ sources: initialSources }: { sources: SourceDTO[] }) {
  const { settings, setSettings, titles, toast } = useApp();
  const router = useRouter();
  const [sources, setSources] = useState(initialSources);
  const [busy, setBusy] = useState<number | null>(null);
  const [addrs, setAddrs] = useState<Record<number, string>>(() => Object.fromEntries(initialSources.map((s) => [s.id, s.address])));
  const [form, setForm] = useState({ name: "", kind: "hls" as SourceDTO["kind"], address: "" });
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState<"progress" | "history" | null>(null);

  const set = (p: Partial<Settings>) => setSettings(p);

  const check = async (s: SourceDTO) => {
    setBusy(s.id);
    try {
      const r = await fetch(`/api/sources/${s.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ check: true, address: addrs[s.id] ?? s.address }),
      });
      const { item } = (await r.json()) as { item: SourceDTO };
      setSources((l) => l.map((x) => (x.id === s.id ? item : x)));
      toast(item.status === "ok" ? `«${item.name}»: ${item.message.toLowerCase()}` : `«${item.name}»: ${item.message.toLowerCase()}`, item.status === "ok" ? "ok" : "error");
    } catch {
      toast("Не удалось проверить источник", "error");
    } finally {
      setBusy(null);
    }
  };

  const toggleSource = async (s: SourceDTO) => {
    setSources((l) => l.map((x) => (x.id === s.id ? { ...x, enabled: !x.enabled } : x)));
    const r = await fetch(`/api/sources/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: !s.enabled }),
    }).catch(() => null);
    if (!r?.ok) {
      setSources((l) => l.map((x) => (x.id === s.id ? { ...x, enabled: s.enabled } : x)));
      toast("Не удалось изменить источник", "error");
    }
  };

  const removeSource = async (s: SourceDTO) => {
    const r = await fetch(`/api/sources/${s.id}`, { method: "DELETE" }).catch(() => null);
    if (r?.ok) {
      setSources((l) => l.filter((x) => x.id !== s.id));
      toast(`«${s.name}» удалён`);
    } else toast("Не удалось удалить", "error");
  };

  const addSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.address.trim()) {
      toast("Укажите название и адрес", "error");
      return;
    }
    setAdding(true);
    try {
      const r = await fetch("/api/sources", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (!r.ok) throw new Error();
      const { item } = (await r.json()) as { item: SourceDTO };
      setSources((l) => [...l, item]);
      setAddrs((a) => ({ ...a, [item.id]: item.address }));
      setForm({ name: "", kind: "hls", address: "" });
      toast("Источник добавлен");
    } catch {
      toast("Не удалось добавить источник", "error");
    } finally {
      setAdding(false);
    }
  };

  const wipe = async (what: "progress" | "history") => {
    const r = await fetch(what === "progress" ? "/api/progress" : "/api/search-history", { method: "DELETE" }).catch(() => null);
    setConfirm(null);
    if (r?.ok) {
      toast(what === "progress" ? "Прогресс просмотра сброшен" : "История поиска очищена");
      router.refresh();
    } else toast("Не удалось выполнить", "error");
  };

  const arts = titles.slice(0, 3).map((t) => t.art);

  return (
    <div className="pt-2">
      <header className="anim-up mb-10">
        <p className="kicker mb-2">Конфигурация</p>
        <h1 className="display text-[clamp(40px,5vw,72px)]">Настройки</h1>
        <p className="mt-3 text-[14px] text-fg3">Все изменения применяются сразу и сохраняются автоматически.</p>
      </header>

      <div className="grid gap-10 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Разделы настроек" className="sticky top-[88px] hidden h-fit lg:block">
          <ul className="space-y-1">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="block rounded-ctl px-3 py-2.5 text-[14px] font-semibold text-fg2 transition hover:bg-surface2 hover:text-fg">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-14">
          {/* Внешний вид */}
          <Section id="look" title="Внешний вид" note="Тема меняет цвета, форму и характер всего интерфейса — включая плеер.">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="radiogroup" aria-label="Тема оформления">
              {THEMES.map((t) => {
                const on = settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    role="radio"
                    aria-checked={on}
                    data-theme={t.id}
                    onClick={() => set({ theme: t.id })}
                    className={`group overflow-hidden rounded-card border-2 bg-bg text-left text-fg transition-transform hover:-translate-y-1 ${
                      on ? "border-accent" : "border-line2"
                    }`}
                  >
                    <div className="flex gap-3 p-3.5">
                      <div className="flex w-5 shrink-0 flex-col items-center gap-1.5 rounded-[calc(var(--r)*0.4)] bg-surface py-2">
                        <span className="h-2.5 w-2.5 rounded-[3px] bg-accent" />
                        <span className="h-1.5 w-2.5 rounded-full bg-fg3/60" />
                        <span className="h-1.5 w-2.5 rounded-full bg-fg3/60" />
                        <span className="h-1.5 w-2.5 rounded-full bg-fg3/60" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-fg3">Каталог</p>
                        <p className="mb-2 mt-0.5 text-[17px] font-extrabold leading-none tracking-tight">Заголовок</p>
                        <div className="mb-2.5 grid grid-cols-3 gap-1.5">
                          {arts.map((a, i) => (
                            <div key={i} className="relative aspect-[2/3] overflow-hidden rounded-[calc(var(--r)*0.3)] border border-line">
                              <Art art={a} variant="poster" />
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-[calc(var(--r)*0.4)] bg-accent px-2.5 py-1 text-[10px] font-bold text-accent-fg">Смотреть</span>
                          <span className="rounded-[calc(var(--r)*0.4)] border border-line2 px-2 py-1 text-[10px] font-semibold text-fg2">Ещё</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-line bg-surface px-4 py-3">
                      <div>
                        <p className="text-[14px] font-bold">{t.name}</p>
                        <p className="text-[12px] text-fg3">{t.note}</p>
                      </div>
                      {on && <CheckCircle2 size={20} className="text-accent" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <Row title="Плотность" note="Размер карточек и отступы в каталоге.">
              <Seg
                value={settings.density}
                onChange={(v) => set({ density: v })}
                options={[
                  ["comfortable", "Свободно"],
                  ["compact", "Компактно"],
                ]}
              />
            </Row>
            <Row title="Уменьшить анимацию" note="Отключает переходы и появление элементов.">
              <Switch checked={settings.reduceMotion} onChange={(v) => set({ reduceMotion: v })} label="Уменьшить анимацию" />
            </Row>
          </Section>

          {/* Воспроизведение */}
          <Section id="playback" title="Воспроизведение">
            <Row title="Автопереход к следующей серии" note="Через 8 секунд после финала.">
              <Switch checked={settings.autoplayNext} onChange={(v) => set({ autoplayNext: v })} label="Автопереход" />
            </Row>
            <Row title="Продолжать с места остановки" note="Если выключено — просмотр всегда начинается сначала.">
              <Switch checked={settings.resume} onChange={(v) => set({ resume: v })} label="Продолжать с места" />
            </Row>
            <Row title="Пропускать заставки автоматически" note="Иначе появится кнопка «Пропустить заставку».">
              <Switch checked={settings.skipIntro} onChange={(v) => set({ skipIntro: v })} label="Пропускать заставки" />
            </Row>
            <Row title="Скорость по умолчанию">
              <Seg
                value={String(settings.speed)}
                onChange={(v) => set({ speed: Number(v) })}
                options={[["0.75", "0.75×"], ["1", "1×"], ["1.25", "1.25×"], ["1.5", "1.5×"]]}
              />
            </Row>
          </Section>

          {/* Звук и субтитры */}
          <Section id="audio" title="Звук и субтитры">
            <Row title="Звуковая дорожка">
              <Seg value={settings.audio} onChange={(v) => set({ audio: v })} options={[["ru", "Русский"], ["en", "English"], ["orig", "Оригинал"]]} />
            </Row>
            <Row title="Субтитры">
              <Seg value={settings.subtitles} onChange={(v) => set({ subtitles: v })} options={[["off", "Выкл."], ["ru", "Русские"], ["en", "English"]]} />
            </Row>
            <Row title="Размер субтитров">
              <Seg value={settings.subtitleSize} onChange={(v) => set({ subtitleSize: v })} options={[["s", "Мелкий"], ["m", "Средний"], ["l", "Крупный"]]} />
            </Row>
            <div className="relative h-[150px] overflow-hidden rounded-card border border-line">
              {arts[0] && <Art art={arts[0]} variant="wide" />}
              <div className="absolute inset-0 grid place-items-end justify-center pb-5">
                <span
                  className={`rounded-[10px] bg-black/70 px-4 py-1.5 font-semibold text-white ${
                    settings.subtitleSize === "s" ? "text-[15px]" : settings.subtitleSize === "l" ? "text-[26px]" : "text-[20px]"
                  }`}
                >
                  {settings.subtitles === "en" ? "— Wait. Do you hear that?" : "— Подожди. Ты слышишь этот звук?"}
                </span>
              </div>
              {settings.subtitles === "off" && (
                <span className="absolute left-3 top-3 tag tag-on-art">Субтитры выключены</span>
              )}
            </div>
          </Section>

          {/* Источники */}
          <Section id="sources" title="Источники" note="Только ваши файлы, Jellyfin и HTTPS/HLS-плейлисты. Проверка адреса выполняется при нажатии «Проверить».">
            <ul className="space-y-3">
              {sources.map((s) => {
                const Icon = s.kind === "local" ? HardDrive : s.kind === "jellyfin" ? Server : Globe;
                const bad = s.status === "unavailable";
                return (
                  <li key={s.id} className={`panel p-4 ${s.enabled ? "" : "opacity-60"}`}>
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-ctl border border-line bg-surface2 text-fg2">
                        <Icon size={20} />
                      </span>
                      <div className="min-w-0 flex-1 basis-[220px]">
                        <p className="truncate text-[15.5px] font-bold tracking-tight">{s.name}</p>
                        <p className={`mt-0.5 flex items-center gap-1.5 text-[12.5px] font-semibold ${bad ? "text-danger" : s.status === "ok" ? "text-ok" : "text-fg3"}`}>
                          {busy === s.id ? <Loader2 size={13} className="spin" /> : bad ? <AlertTriangle size={13} /> : <CheckCircle2 size={13} />}
                          {busy === s.id ? "Проверяем…" : s.message || "Не проверялся"}
                          {s.lastCheckedAt && busy !== s.id && <span className="font-normal text-fg3" suppressHydrationWarning>· {fmtAgo(s.lastCheckedAt)}</span>}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button className="btn btn-soft btn-sm" onClick={() => check(s)} disabled={busy === s.id}>
                          Проверить
                        </button>
                        <Switch checked={s.enabled} onChange={() => toggleSource(s)} label={`Источник «${s.name}»`} />
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => removeSource(s)} aria-label={`Удалить «${s.name}»`}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    <label className="mt-3 block">
                      <span className="sr-only">Адрес источника «{s.name}»</span>
                      <input
                        value={addrs[s.id] ?? s.address}
                        onChange={(e) => setAddrs((a) => ({ ...a, [s.id]: e.target.value }))}
                        className="h-10 w-full rounded-ctl border border-line bg-bg2 px-3 font-mono text-[12.5px] text-fg2 outline-none focus:border-accent"
                      />
                    </label>
                  </li>
                );
              })}
              {sources.length === 0 && <li className="panel p-6 text-center text-[14px] text-fg3">Источников нет — добавьте первый ниже.</li>}
            </ul>

            <form onSubmit={addSource} className="panel grid gap-3 p-4 md:grid-cols-[1fr_150px_1.4fr_auto]">
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Название"
                aria-label="Название источника"
                className="h-11 rounded-ctl border border-line bg-bg2 px-3 text-[14px] outline-none placeholder:text-fg3 focus:border-accent"
              />
              <select
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value as SourceDTO["kind"] })}
                aria-label="Тип источника"
                className="h-11 rounded-ctl border border-line bg-bg2 px-3 text-[14px] outline-none focus:border-accent"
              >
                <option value="hls">HTTPS / HLS</option>
                <option value="jellyfin">Jellyfin</option>
                <option value="local">Папка</option>
              </select>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="https://… или путь к папке"
                aria-label="Адрес источника"
                className="h-11 rounded-ctl border border-line bg-bg2 px-3 font-mono text-[13px] outline-none placeholder:text-fg3 focus:border-accent"
              />
              <button className="btn btn-primary" disabled={adding}>
                {adding ? <Loader2 size={16} className="spin" /> : <Plus size={16} />} Добавить
              </button>
            </form>
          </Section>

          {/* Данные */}
          <Section id="data" title="Данные">
            <Row title="Сбросить прогресс просмотра" note="Очистит «Продолжить просмотр» и историю. Медиатека не пострадает.">
              {confirm === "progress" ? (
                <Confirm onYes={() => wipe("progress")} onNo={() => setConfirm(null)} />
              ) : (
                <button className="btn btn-soft btn-sm" onClick={() => setConfirm("progress")}>
                  Сбросить
                </button>
              )}
            </Row>
            <Row title="Очистить историю поиска">
              {confirm === "history" ? (
                <Confirm onYes={() => wipe("history")} onNo={() => setConfirm(null)} />
              ) : (
                <button className="btn btn-soft btn-sm" onClick={() => setConfirm("history")}>
                  Очистить
                </button>
              )}
            </Row>
          </Section>

          {/* Клавиши */}
          <Section id="keys" title="Горячие клавиши">
            <div className="grid gap-x-10 gap-y-2.5 sm:grid-cols-2">
              {(
                [
                  ["/  или  Ctrl K", "Поиск"],
                  ["Пробел / K", "Пауза и воспроизведение"],
                  ["← → / J L", "Перемотка ±10 с"],
                  ["Shift + ← →", "Перемотка ±30 с"],
                  ["↑ ↓", "Громкость"],
                  ["M", "Выключить звук"],
                  ["C", "Субтитры"],
                  ["F", "На весь экран"],
                  ["N / P", "Следующая / предыдущая серия"],
                  ["I", "Диагностика"],
                  ["Esc", "Назад"],
                ] as const
              ).map(([k, d]) => (
                <div key={k} className="flex items-center justify-between gap-4 border-b border-line py-2.5">
                  <span className="text-[14px] text-fg2">{d}</span>
                  <span className="kbd whitespace-nowrap">{k}</span>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 space-y-5" aria-labelledby={`${id}-h`}>
      <div>
        <h2 id={`${id}-h`} className="text-[26px] font-extrabold tracking-tight">
          {title}
        </h2>
        {note && <p className="mt-1.5 max-w-[640px] text-[14px] text-fg3">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Row({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-card border border-line bg-surface px-5 py-4">
      <div className="min-w-0 flex-1 basis-[240px]">
        <p className="text-[15px] font-bold tracking-tight">{title}</p>
        {note && <p className="mt-0.5 text-[13px] text-fg3">{note}</p>}
      </div>
      {children}
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-[30px] w-[54px] shrink-0 rounded-full border transition-colors ${
        checked ? "border-accent bg-accent" : "border-line2 bg-surface2"
      }`}
    >
      <span
        className={`absolute top-[3px] h-5 w-5 rounded-full transition-all duration-200 ${
          checked ? "left-[27px] bg-accent-fg" : "left-[3px] bg-fg2"
        }`}
      />
    </button>
  );
}

function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: readonly (readonly [T, string])[] }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-ctl border border-line bg-bg2 p-1" role="radiogroup">
      {options.map(([v, label]) => (
        <button
          key={v}
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={`rounded-[calc(var(--r)*0.45)] px-3.5 py-2 text-[13px] font-bold transition-colors ${
            value === v ? "bg-accent text-accent-fg" : "text-fg2 hover:text-fg"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Confirm({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[13px] text-fg2">Точно?</span>
      <button className="btn btn-sm bg-danger text-white" onClick={onYes}>
        Да
      </button>
      <button className="btn btn-soft btn-sm" onClick={onNo}>
        Отмена
      </button>
    </div>
  );
}
