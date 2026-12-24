import { useId, type ReactNode } from "react";
import type { ArtSpec } from "@/lib/types";

function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const hsl = (h: number, s: number, l: number, a = 1) => `hsl(${h % 360} ${s}% ${l}% / ${a})`;
const f = (n: number) => Math.round(n * 10) / 10;

function ridge(r: () => number, W: number, H: number, base: number, amp: number) {
  const p1 = r() * 6;
  const p2 = r() * 6;
  const p3 = r() * 6;
  const steps = 36;
  let d = `M0 ${H} L0 ${f(base)}`;
  for (let i = 0; i <= steps; i++) {
    const x = (W / steps) * i;
    const t = i / steps;
    const y =
      base +
      Math.sin(t * 5 + p1) * amp * 0.5 +
      Math.sin(t * 11 + p2) * amp * 0.28 +
      Math.sin(t * 23 + p3) * amp * 0.12;
    d += ` L${f(x)} ${f(y)}`;
  }
  return `${d} L${W} ${H} Z`;
}

function wave(W: number, H: number, base: number, amp: number, freq: number, phase: number) {
  const steps = 48;
  let d = `M0 ${H} L0 ${f(base)}`;
  for (let i = 0; i <= steps; i++) {
    const x = (W / steps) * i;
    d += ` L${f(x)} ${f(base + Math.sin((i / steps) * Math.PI * 2 * freq + phase) * amp)}`;
  }
  return `${d} L${W} ${H} Z`;
}

type Props = {
  art: ArtSpec;
  variant?: "wide" | "poster";
  className?: string;
  /** сдвиг сида — чтобы кадры серий отличались друг от друга */
  shift?: number;
  /** реальный постер/кадр из TMDB (если он есть у бэкенда KADR) */
  src?: string | null;
  /** описание для alt (сейчас декоративно, aria-hidden) */
  alt?: string;
};

const TMDB_W500 = "https://image.tmdb.org/t/p/w500";
const TMDB_W1280 = "https://image.tmdb.org/t/p/w1280";

/** TMDB отдаёт относительный путь; собираем абсолютный URL нужного размера. */
export function tmdbUrl(path: string | null | undefined, variant: "wide" | "poster"): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  if (!path.startsWith("/")) return path;
  return (variant === "poster" ? TMDB_W500 : TMDB_W1280) + path;
}

export default function Art({ art, variant = "wide", className = "", shift = 0, src = null }: Props) {
  const uid = useId().replace(/:/g, "");
  const poster = variant === "poster";
  const W = poster ? 400 : 1600;
  const H = poster ? 600 : 900;
  const m = Math.min(W, H);
  const { a, b, c } = art;
  const sh = shift * 17;
  const r = rng(art.seed * 977 + (poster ? 5 : 3) + shift * 131);
  const A = a + sh;
  const B = b + sh;
  const C = c + (sh % 40);
  const id = (n: string) => `${n}${uid}`;

  const defs: ReactNode = (
    <defs>
      <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={hsl(A, 55, 7)} />
        <stop offset="0.55" stopColor={hsl(B, 50, 20)} />
        <stop offset="1" stopColor={hsl(C, 70, 42)} />
      </linearGradient>
      <linearGradient id={id("night")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={hsl(A, 60, 5)} />
        <stop offset="0.7" stopColor={hsl(B, 55, 14)} />
        <stop offset="1" stopColor={hsl(B, 55, 24)} />
      </linearGradient>
      <radialGradient id={id("glow")} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={hsl(C, 95, 66, 0.9)} />
        <stop offset="0.45" stopColor={hsl(C, 90, 55, 0.28)} />
        <stop offset="1" stopColor={hsl(C, 90, 55, 0)} />
      </radialGradient>
      <radialGradient id={id("orb")} cx="0.35" cy="0.3" r="0.9">
        <stop offset="0" stopColor={hsl(C, 90, 72)} />
        <stop offset="0.55" stopColor={hsl(B, 70, 38)} />
        <stop offset="1" stopColor={hsl(A, 70, 12)} />
      </radialGradient>
      <linearGradient id={id("beam")} x1="1" y1="0" x2="0" y2="0">
        <stop offset="0" stopColor={hsl(C, 95, 75, 0.7)} />
        <stop offset="1" stopColor={hsl(C, 95, 75, 0)} />
      </linearGradient>
      <linearGradient id={id("shade")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.55" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.4" />
      </linearGradient>
    </defs>
  );

  const stars = (count: number, limit = 0.6) =>
    Array.from({ length: count }, (_, i) => {
      const x = r() * W;
      const y = r() * H * limit;
      const s = r() * (poster ? 1.6 : 2.2) + 0.4;
      return <circle key={i} cx={f(x)} cy={f(y)} r={f(s)} fill="#fff" opacity={f(0.25 + r() * 0.6)} />;
    });

  let body: ReactNode = null;

  switch (art.style) {
    case "sun": {
      const hy = H * 0.66;
      const cx = W * (0.4 + r() * 0.2);
      body = (
        <>
          <rect width={W} height={H} fill={`url(#${id("sky")})`} />
          <circle cx={cx} cy={hy - m * 0.04} r={m * 0.62} fill={`url(#${id("glow")})`} />
          <circle cx={cx} cy={hy - m * 0.04} r={m * 0.24} fill={`url(#${id("orb")})`} />
          {[0.1, 0.16, 0.22].map((o, i) => (
            <rect key={i} x={cx - m * 0.26} y={hy - m * (0.04 - o * 0.2) - m * 0.1 + i * m * 0.045} width={m * 0.52} height={m * 0.012 * (i + 1)} fill={hsl(B, 55, 18)} opacity="0.85" />
          ))}
          <path d={ridge(r, W, H, hy, m * 0.08)} fill={hsl(A, 45, 9)} />
          <path d={ridge(r, W, H, hy + m * 0.1, m * 0.06)} fill={hsl(A, 45, 6)} />
          <path d={ridge(r, W, H, hy + m * 0.2, m * 0.05)} fill={hsl(A, 40, 3)} />
        </>
      );
      break;
    }
    case "ridge": {
      body = (
        <>
          <rect width={W} height={H} fill={`url(#${id("night")})`} />
          {stars(poster ? 40 : 90, 0.5)}
          <circle cx={W * (0.62 + r() * 0.2)} cy={H * 0.2} r={m * 0.2} fill={`url(#${id("glow")})`} />
          <circle cx={W * 0.72} cy={H * 0.2} r={m * 0.055} fill={hsl(C, 80, 90)} />
          <path d={ridge(r, W, H, H * 0.5, m * 0.12)} fill={hsl(B, 45, 24)} />
          <path d={ridge(r, W, H, H * 0.6, m * 0.12)} fill={hsl(B, 45, 17)} />
          <rect y={H * 0.58} width={W} height={H * 0.1} fill={hsl(C, 60, 60, 0.08)} />
          <path d={ridge(r, W, H, H * 0.72, m * 0.1)} fill={hsl(A, 45, 10)} />
          <path d={ridge(r, W, H, H * 0.85, m * 0.08)} fill={hsl(A, 45, 5)} />
        </>
      );
      break;
    }
    case "rings": {
      const cx = W * 0.5;
      const cy = H * (poster ? 0.42 : 0.5);
      body = (
        <>
          <rect width={W} height={H} fill={hsl(A, 55, 6)} />
          <circle cx={cx} cy={cy} r={m * 0.7} fill={`url(#${id("glow")})`} opacity="0.55" />
          {Array.from({ length: 9 }, (_, i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={m * (0.1 + i * 0.075)}
              fill="none"
              stroke={hsl(i % 2 ? B : C, 80, 62, f(0.8 - i * 0.075))}
              strokeWidth={i === 0 ? 3 : 1.6}
            />
          ))}
          <circle cx={cx} cy={cy} r={m * 0.07} fill={`url(#${id("orb")})`} />
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x="0" y={H * 0.78 + i * (H * 0.03)} width={W} height="1" fill={hsl(C, 70, 60, 0.18)} />
          ))}
        </>
      );
      break;
    }
    case "city": {
      const layer = (base: number, minH: number, maxH: number, fill: string, lit: boolean) => {
        const items: ReactNode[] = [];
        let x = -10;
        let k = 0;
        while (x < W) {
          const w = m * (0.05 + r() * 0.07);
          const h = minH + r() * (maxH - minH);
          items.push(<rect key={`b${base}${k}`} x={f(x)} y={f(base - h)} width={f(w)} height={f(h + H)} fill={fill} />);
          if (lit) {
            const cols = Math.floor(w / (m * 0.022));
            const rows = Math.floor(h / (m * 0.04));
            for (let i = 0; i < cols; i++)
              for (let j = 0; j < rows; j++) {
                if (r() > 0.88)
                  items.push(
                    <rect
                      key={`w${base}${k}${i}${j}`}
                      x={f(x + m * 0.01 + i * m * 0.022)}
                      y={f(base - h + m * 0.018 + j * m * 0.04)}
                      width={f(m * 0.01)}
                      height={f(m * 0.016)}
                      fill={hsl(C, 90, 70)}
                      opacity={f(0.5 + r() * 0.5)}
                    />,
                  );
              }
          }
          x += w + r() * m * 0.012;
          k++;
        }
        return items;
      };
      body = (
        <>
          <rect width={W} height={H} fill={`url(#${id("sky")})`} />
          {stars(poster ? 20 : 40, 0.35)}
          <circle cx={W * 0.3} cy={H * 0.3} r={m * 0.4} fill={`url(#${id("glow")})`} opacity="0.5" />
          {layer(H * 0.78, m * 0.12, m * 0.34, hsl(B, 45, 14), false)}
          {layer(H * 0.92, m * 0.1, m * 0.4, hsl(A, 45, 6), true)}
        </>
      );
      break;
    }
    case "stripes": {
      const vx = W * 0.5;
      const vy = H * 0.52;
      body = (
        <>
          <rect width={W} height={H} fill={`url(#${id("sky")})`} />
          <circle cx={vx} cy={vy - m * 0.02} r={m * 0.5} fill={`url(#${id("glow")})`} />
          <circle cx={vx} cy={vy - m * 0.06} r={m * 0.15} fill={hsl(C, 90, 70)} />
          {[0.1, 0.2, 0.3].map((o, i) => (
            <rect key={i} x="0" y={vy - m * (0.05 + o * 0.35)} width={W} height={m * 0.015 * (i + 1)} fill={hsl(B, 60, 14)} opacity="0.55" />
          ))}
          <path d={ridge(r, W, H, vy, m * 0.05)} fill={hsl(A, 40, 7)} />
          <rect y={vy + m * 0.02} width={W} height={H} fill={hsl(A, 40, 5)} />
          <polygon points={`${f(vx - 6)},${f(vy)} ${f(vx + 6)},${f(vy)} ${f(W * 0.98)},${H} ${f(W * 0.02)},${H}`} fill={hsl(A, 20, 14)} />
          {Array.from({ length: 7 }, (_, i) => {
            const t = (i + 1) / 8;
            const y = vy + (H - vy) * t * t;
            const w = 2 + t * t * (poster ? 14 : 22);
            const h = 6 + t * t * (poster ? 50 : 70);
            return <rect key={i} x={f(vx - w / 2)} y={f(y)} width={f(w)} height={f(h)} fill={hsl(C, 90, 65)} opacity="0.9" />;
          })}
        </>
      );
      break;
    }
    case "orbit": {
      const px = W * (poster ? 0.55 : 0.64);
      const py = H * (poster ? 0.42 : 0.48);
      const pr = m * (poster ? 0.26 : 0.27);
      const rx = pr * 1.9;
      const ry = pr * 0.42;
      body = (
        <>
          <rect width={W} height={H} fill={hsl(A, 60, 5)} />
          <circle cx={px} cy={py} r={m * 0.8} fill={`url(#${id("glow")})`} opacity="0.35" />
          {stars(poster ? 60 : 140, 1)}
          <g transform={`rotate(-18 ${f(px)} ${f(py)})`}>
            <path d={`M${f(px - rx)} ${f(py)} A${f(rx)} ${f(ry)} 0 0 1 ${f(px + rx)} ${f(py)}`} fill="none" stroke={hsl(C, 80, 70, 0.6)} strokeWidth="3" />
            <path d={`M${f(px - rx * 0.86)} ${f(py)} A${f(rx * 0.86)} ${f(ry * 0.86)} 0 0 1 ${f(px + rx * 0.86)} ${f(py)}`} fill="none" stroke={hsl(B, 70, 60, 0.4)} strokeWidth="6" />
          </g>
          <circle cx={px} cy={py} r={pr} fill={`url(#${id("orb")})`} />
          <g transform={`rotate(-18 ${f(px)} ${f(py)})`}>
            <path d={`M${f(px - rx)} ${f(py)} A${f(rx)} ${f(ry)} 0 0 0 ${f(px + rx)} ${f(py)}`} fill="none" stroke={hsl(C, 80, 75, 0.95)} strokeWidth="3" />
            <path d={`M${f(px - rx * 0.86)} ${f(py)} A${f(rx * 0.86)} ${f(ry * 0.86)} 0 0 0 ${f(px + rx * 0.86)} ${f(py)}`} fill="none" stroke={hsl(B, 70, 60, 0.55)} strokeWidth="6" />
          </g>
          <circle cx={W * 0.16} cy={H * 0.72} r={m * 0.05} fill={hsl(B, 40, 30)} />
          <circle cx={W * 0.15} cy={H * 0.71} r={m * 0.05} fill={hsl(A, 50, 6)} opacity="0.5" />
        </>
      );
      break;
    }
    case "waves": {
      const tx = W * (poster ? 0.66 : 0.72);
      const base = H * 0.66;
      const th = m * 0.5;
      const tw = m * 0.07;
      body = (
        <>
          <rect width={W} height={H} fill={`url(#${id("night")})`} />
          {stars(poster ? 36 : 80, 0.45)}
          <polygon
            points={`${f(tx)},${f(base - th)} ${f(tx - W * 0.95)},${f(base - th - m * 0.22)} ${f(tx - W * 0.95)},${f(base - th + m * 0.2)}`}
            fill={`url(#${id("beam")})`}
          />
          <circle cx={tx} cy={base - th} r={m * 0.12} fill={`url(#${id("glow")})`} />
          <polygon points={`${f(tx - tw)},${f(base)} ${f(tx + tw)},${f(base)} ${f(tx + tw * 0.62)},${f(base - th)} ${f(tx - tw * 0.62)},${f(base - th)}`} fill={hsl(A, 20, 12)} />
          <rect x={f(tx - tw * 0.75)} y={f(base - th * 0.62)} width={f(tw * 1.5)} height={f(th * 0.1)} fill={hsl(C, 85, 55)} opacity="0.9" />
          <rect x={f(tx - tw * 0.8)} y={f(base - th - m * 0.045)} width={f(tw * 1.6)} height={f(m * 0.05)} fill={hsl(C, 95, 78)} />
          <path d={wave(W, H, base, m * 0.015, 5, 1)} fill={hsl(B, 55, 18)} />
          <path d={wave(W, H, base + m * 0.07, m * 0.02, 4, 2.4)} fill={hsl(B, 55, 13)} />
          <path d={wave(W, H, base + m * 0.15, m * 0.025, 3, 4)} fill={hsl(A, 55, 8)} />
          <path d={wave(W, H, base + m * 0.25, m * 0.03, 2.4, 0.4)} fill={hsl(A, 55, 4)} />
        </>
      );
      break;
    }
  }

  const img = tmdbUrl(src ?? (variant === "poster" ? art.poster : art.wide), variant);
  if (img) {
    return (
      <div className={`grain absolute inset-0 overflow-hidden bg-surface ${className}`} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={img}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`grain absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      <svg
        className="art-svg h-full w-full"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        {defs}
        {body}
        <rect width={W} height={H} fill={`url(#${id("shade")})`} />
      </svg>
    </div>
  );
}
