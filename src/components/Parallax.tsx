"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Lapisan Parallax Scrolling — kandungan bergerak pada kelajuan berbeza
 * semasa halaman ditatal untuk memberi kedalaman 3D (gaya berlapis).
 *
 * - speed > 0  → bergerak lebih lambat daripada tatalan (rasa jauh / latar)
 * - speed < 0  → bergerak lebih pantas daripada tatalan (rasa dekat / depan)
 * - fade       → pudar keluar apabila dilalui semasa tatalan (untuk hero)
 *
 * Menghormati prefers-reduced-motion (langsung tiada anjakan) dan hanya
 * menggunakan transform + rAF supaya kekal lancar pada peranti lemah.
 */
export default function Parallax({
  speed = 0.2,
  fade = false,
  className = "",
  style,
  children,
}: {
  speed?: number;
  fade?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      el.style.transform = `translate3d(0, ${(y * speed).toFixed(1)}px, 0)`;
      if (fade) {
        const vh = window.innerHeight || 1;
        const o = Math.max(0, Math.min(1, 1 - y / (vh * 0.85)));
        el.style.opacity = o.toFixed(3);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [speed, fade]);

  return (
    <div ref={ref} className={`pm-parallax will-change-transform ${className}`} style={style}>
      {children}
    </div>
  );
}
