"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { artworkUrl, pixelUrl, useCountUp } from "../lib/pokemon";
import { useT } from "../lib/i18n";
import { useRipple } from "../components/Ripple";
import { useMagnet } from "../lib/motion";
import Parallax from "./Parallax";

function BlurWords({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span
          key={`${w}-${i}`}
          className="anim-rise inline-block"
          style={{ animationDelay: `${delay + i * 0.09}s` }}
        >
          {w}
          {i < text.split(" ").length - 1 ? "\u00a0" : ""}
        </span>
      ))}
    </>
  );
}

function LiveWord() {
  const t = useT();
  const LIVE_WORDS = t("hero.live").split("|");
  const [i, setI] = useState(0);
  useEffect(() => {
    const t2 = setInterval(() => setI((v) => (v + 1) % LIVE_WORDS.length), 2600);
    return () => clearInterval(t2);
  }, [LIVE_WORDS.length]);
  return (
    <span className="relative inline-grid" aria-hidden>
      <span className="invisible">{LIVE_WORDS[Math.min(2, LIVE_WORDS.length - 1)]}</span>
      <span key={i} className="live-word absolute inset-0 text-gradient">
        {LIVE_WORDS[i]}
      </span>
    </span>
  );
}

function MarqueeRow() {
  const ids = [1, 4, 7, 25, 133, 143, 150, 94, 131, 6, 9, 3, 149, 39, 68, 65, 130, 59];
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-6 overflow-hidden opacity-25 md:opacity-35">
      <Parallax speed={-0.06}>
      <div className="flex w-max animate-[marquee_38s_linear_infinite] items-end gap-10 will-change-transform">
        {[...ids, ...ids].map((id, i) => (
          <img
            key={`${id}-${i}`}
            src={pixelUrl(id)}
            alt=""
            width="72"
            height="72"
            loading="eager"
            className="size-14 object-contain sm:size-18"
          />
        ))}
      </div>
      </Parallax>
    </div>
  );
}

export default function Hero({
  query,
  onQueryChange,
  total,
  onExplore,
}: {
  query: string;
  onQueryChange: (q: string) => void;
  total: number;
  onExplore: () => void;
}) {
  const ripple = useRipple();
  const t = useT();
  const [visible, setVisible] = useState(false);
  const ctaRef = useMagnet<HTMLDivElement>(0.18);
  const tiltRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisible(true);
  }, []);

  useEffect(() => {
    let raf = 0;
    let tx = 0;
    let ty = 0;
    const flush = () => {
      raf = 0;
      if (tiltRef.current) {
        tiltRef.current.style.setProperty("--tx", tx.toFixed(3));
        tiltRef.current.style.setProperty("--ty", ty.toFixed(3));
      }
    };
    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(flush);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const countSpecies = useCountUp(total || 1025, visible);
  const countTypes = useCountUp(18, visible, 900);
  const countGens = useCountUp(9, visible, 700);

  return (
    <section
      id="rumah"
      className="relative flex min-h-svh flex-col justify-center overflow-hidden px-5 pt-14 sm:px-8 lg:px-16"
    >
      <Parallax
        speed={0.32}
        className="pointer-events-none absolute right-[4%] top-[16%] z-10 hidden w-40 select-none lg:block xl:w-52"
      >
        <img
          src={artworkUrl(25)}
          alt="Pikachu"
          width={300}
          height={300}
          className="anim-float w-full drop-shadow-xl"
        />
      </Parallax>

      <Parallax speed={0.12} fade className="relative z-20 mx-auto w-full max-w-6xl">
        <p
          className="shiny-text anim-rise mb-5 inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-low/80 px-4 py-1.5 font-display text-xs font-semibold uppercase tracking-widest backdrop-blur-md"
          style={{ animationDelay: "0s" }}
        >
          {t("hero.badge")}
        </p>

        <h1
          className="font-display text-5xl font-extrabold leading-[1.05] tracking-tight text-on-surface sm:text-6xl lg:text-7xl"
        >
          <span className="sr-only">{t("hero.head1")}</span>
          <div ref={tiltRef} className="tilt-3d" aria-hidden>
            <span className="text-3d">
              <BlurWords text={t("hero.head1")} delay={0.1} />
            </span>
            <br />
            <span className="anim-rise" style={{ animationDelay: "0.45s" }}>
              {t("hero.head2")}&nbsp;
              <LiveWord />
            </span>
          </div>
        </h1>

        <p
          className="anim-rise mt-6 max-w-xl text-lg leading-relaxed text-on-surface-variant"
          style={{ animationDelay: "0.8s" }}
        >
          {t("hero.sub")}{" "}
          <span className="font-semibold text-on-surface">
            {t("hero.counts")
              .replace("{s}", String(countSpecies))
              .replace("{t}", String(countTypes))
              .replace("{g}", String(countGens))}
          </span>
        </p>

        <div
          className="anim-rise mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          style={{ animationDelay: "1s" }}
        >
          <div className="flex h-14 w-full max-w-md items-center gap-3 rounded-full border border-outline-variant bg-surface-container-low/70 px-5 shadow-e1 backdrop-blur-md transition-shadow focus-within:shadow-e2">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="shrink-0 text-on-surface-variant"
              aria-hidden
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.2-3.2" />
            </svg>
            <input
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onExplore()}
              placeholder={t("hero.search")}
              aria-label={t("hero.search")}
              className="h-full w-full bg-transparent text-base text-on-surface outline-none placeholder:text-on-surface-variant/70"
            />
          </div>
          <div ref={ctaRef} className="star-border magnet shrink-0 shadow-e2">
          <button
            type="button"
            onClick={(e) => {
              ripple(e);
              onExplore();
            }}
            className="flex h-14 items-center justify-center gap-2 overflow-hidden rounded-full bg-primary px-7 font-display text-base font-bold text-on-primary transition-transform active:scale-95"
          >
            {t("hero.cta")}
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M12 19V5m-6 6 6 6 6-6" />
            </svg>
          </button>
          </div>
        </div>

        <div className="mb-20 mt-10 w-fit">
          <div
            className="anim-rise flex flex-wrap items-center gap-x-7 gap-y-3 rounded-3xl border border-outline-variant bg-surface-low/85 px-7 py-5 shadow-e1 backdrop-blur-sm"
            style={{ animationDelay: "1.15s" }}
          >
            {t("hero.stats")
              .split("|")
              .map((label, i) => [label, [countSpecies, countTypes, countGens][i]] as [string, number])
              .map(([label, n], i) => (
              <Fragment key={label}>
                {i > 0 && (
                  <span aria-hidden className="hidden h-9 w-px bg-outline-variant sm:block" />
                )}
                <div className="text-on-surface-variant">
                  <p className="font-display text-3xl font-extrabold text-on-surface">
                    {n}
                    {label === t("hero.stats").split("|")[1] ? "+" : ""}
                  </p>
                  <p className="text-sm font-medium">{label}</p>
                </div>
              </Fragment>
              ))}
          </div>
        </div>
      </Parallax>

      <MarqueeRow />

      <div
        aria-hidden
        className="absolute bottom-20 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-on-surface-variant/70 md:flex"
      >
        <span className="font-display text-[10px] font-semibold uppercase tracking-[0.3em]">
          Tatal
        </span>
        <span className="h-8 w-px animate-pulse bg-outline" />
      </div>
    </section>
  );
}
