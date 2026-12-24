"use client";

import { useState } from "react";

/**
 * Параллакс-кадр для шапки карточки тайтла: картинка слегка смещается
 * вслед за курсором (только transform, без лишних перерисовок).
 */
export function ParallaxArt({ children }: { children: React.ReactNode }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        setPos({ x, y });
      }}
      onMouseLeave={() => setPos({ x: 0, y: 0 })}
    >
      <div
        className="absolute inset-[-4%] transition-transform duration-300 ease-out will-change-transform"
        style={{ transform: `translate3d(${(-pos.x * 14).toFixed(1)}px, ${(-pos.y * 10).toFixed(1)}px, 0) scale(1.02)` }}
      >
        {children}
      </div>
    </div>
  );
}
