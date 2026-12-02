"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "../lib/i18n";
import { playUiSfx } from "../lib/sound";

type Review = { id: string; n: string; r: number; t: string; ts: number };

const AVATAR_BG = [
  "linear-gradient(135deg, #f43f5e, #f97316)",
  "linear-gradient(135deg, #a855f7, #6366f1)",
  "linear-gradient(135deg, #0ea5e9, #6366f1)",
  "linear-gradient(135deg, #10b981, #0ea5e9)",
  "linear-gradient(135deg, #ffc531, #f97316)",
  "linear-gradient(135deg, #22d3ee, #10b981)",
];

function Star({ filled, size = 16 }: { filled: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path
        d="M12 2.6l2.9 6.1 6.6.9-4.8 4.7 1.2 6.6L12 17.8l-5.9 3.1 1.2-6.6L2.5 9.6l6.6-.9L12 2.6Z"
        fill={filled ? "#ffc531" : "none"}
        stroke={filled ? "#f59e0b" : "currentColor"}
        strokeOpacity={filled ? 1 : 0.45}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function timeAgo(ts: number): string {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 45) return "baru sahaja";
  if (s < 3600) return `${Math.floor(s / 60)} minit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} hari lalu`;
  return new Date(ts).toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric" });
}

export default function ReviewSection() {
  const tr = useT();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [liveOk, setLiveOk] = useState(true);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setName(localStorage.getItem("md-ulasan-nama") ?? "");
    } catch {
      /* abaikan */
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/ulasan", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data.reviews)) {
        setReviews(data.reviews);
        setLiveOk(true);
      } else {
        setLiveOk(false);
      }
    } catch {
      setLiveOk(false);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 4000);
    return () => clearInterval(id);
  }, [refresh]);

  const avg = reviews.length ? reviews.reduce((a, r) => a + r.r, 0) / reviews.length : 0;
  const dist = [5, 4, 3, 2, 1].map((st) => reviews.filter((r) => r.r === st).length);

  const submit = async () => {
    if (sending) return;
    if (!rating) {
      setNotice("Pilih bintang rating dahulu (1-5).");
      playUiSfx("error");
      return;
    }
    if (text.trim().length < 3) {
      setNotice("Tulis ulasan anda (minimum 3 aksara).");
      playUiSfx("error");
      return;
    }
    setSending(true);
    setNotice("");
    try {
      const res = await fetch("/api/ulasan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ n: name.trim(), r: rating, t: text.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setNotice(String(data.error ?? "Gagal menghantar ulasan."));
        playUiSfx("error");
      } else {
        try {
          if (name.trim()) localStorage.setItem("md-ulasan-nama", name.trim());
        } catch {
          /* abaikan */
        }
        setReviews(Array.isArray(data.reviews) ? data.reviews : reviews);
        setText("");
        setRating(0);
        playUiSfx("success");
        requestAnimationFrame(() => listRef.current?.scrollTo({ top: 0, behavior: "smooth" }));
      }
    } catch {
      setNotice("Gagal menghantar ulasan — semak sambungan anda.");
      playUiSfx("error");
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      aria-label={tr("nav.ulasan")}
      className="relative mx-auto flex min-h-svh w-full max-w-5xl flex-col px-5 pb-10 pt-24 sm:px-8"
    >
      {/* Pengepala */}
      <div className="anim-rise flex shrink-0 items-center gap-4" style={{ animationDelay: "0.05s" }}>
        <span
          className="relative grid size-14 shrink-0 place-items-center rounded-[1.4rem] shadow-e2"
          style={{ background: "linear-gradient(135deg, #ffc531, #f97316, #f43f5e)" }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden>
            <path
              d="M12 2.6l2.9 6.1 6.6.9-4.8 4.7 1.2 6.6L12 17.8l-5.9 3.1 1.2-6.6L2.5 9.6l6.6-.9L12 2.6Z"
              fill="#ffffff"
              stroke="#ffffff"
              strokeOpacity="0.7"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
          <span aria-hidden className="px-ring" />
        </span>
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            <span
              className="pokex-gradient-text"
              style={{ backgroundImage: "linear-gradient(90deg, #ffc531, #f97316, #f43f5e, #ffc531)" }}
            >
              Ulasan &amp; Rating
            </span>
          </h1>
          <p className="mt-0.5 text-sm leading-snug text-on-surface-variant">
            Berikan ulasan &amp; rating anda secara masa nyata — dilihat oleh semua pengunjung termasuk pemilik PokeMondo
          </p>
        </div>
        <span className="ml-auto hidden shrink-0 items-center gap-1.5 rounded-full border border-outline-variant/70 bg-surface-container/70 px-3 py-1.5 text-[11px] font-bold text-on-surface-variant sm:inline-flex">
          <i aria-hidden className="size-1.5 rounded-full bg-[#00a878] animate-pulse" />
          Masa nyata
        </span>
      </div>

      <div className="anim-rise mt-6 grid shrink-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" style={{ animationDelay: "0.1s" }}>
        {/* Ringkasan */}
        <div className="rounded-[1.5rem] border border-outline-variant p-6 shadow-e2" style={{ background: "var(--md-surface-container-low)" }}>
          <div className="flex items-center gap-4">
            <span className="font-display text-5xl font-black tabular-nums text-on-surface">
              {reviews.length ? avg.toFixed(1) : "—"}
            </span>
            <div>
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} filled={i <= Math.round(avg)} size={18} />
                ))}
              </div>
              <p className="mt-1 text-xs font-semibold text-on-surface-variant">
                {reviews.length} ulasan daripada pengunjung
              </p>
            </div>
          </div>
          <div className="mt-4 space-y-1.5">
            {dist.map((count, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="inline-flex w-8 items-center gap-1 text-[11px] font-bold text-on-surface-variant">
                  {5 - i}
                  <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden>
                    <path d="M12 2.6l2.9 6.1 6.6.9-4.8 4.7 1.2 6.6L12 17.8l-5.9 3.1 1.2-6.6L2.5 9.6l6.6-.9L12 2.6Z" fill="#ffc531" />
                  </svg>
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container-high">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${reviews.length ? (count / reviews.length) * 100 : 0}%`,
                      background: "linear-gradient(90deg, #ffc531, #f97316)",
                    }}
                  />
                </div>
                <span className="w-6 text-right text-[11px] tabular-nums text-on-surface-variant">{count}</span>
              </div>
            ))}
          </div>
          <p className={`mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold ${liveOk ? "text-on-surface-variant" : "text-amber-600 dark:text-amber-400"}`}>
            <i aria-hidden className={`size-1.5 rounded-full ${liveOk ? "bg-[#00a878] animate-pulse" : "bg-amber-500"}`} />
            {liveOk ? "Bersegerak automatik setiap 4 saat" : "Sambungan lambat — sedang mencuba semula…"}
          </p>
        </div>

        {/* Borang */}
        <div className="rounded-[1.5rem] border border-outline-variant p-6 shadow-e2" style={{ background: "var(--md-surface-container-low)" }}>
          <p className="font-display text-sm font-extrabold text-on-surface">Tulis ulasan anda</p>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex gap-1" role="radiogroup" aria-label="Rating bintang">
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  key={i}
                  type="button"
                  data-sfx="click"
                  role="radio"
                  aria-checked={rating === i}
                  aria-label={`${i} bintang`}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(0)}
                  onClick={() => setRating(i)}
                  className={`transition-transform ${i <= (hover || rating) ? "scale-110" : "scale-100 opacity-60 hover:opacity-100"}`}
                >
                  <Star filled={i <= (hover || rating)} size={26} />
                </button>
              ))}
            </div>
            <span className="text-[11px] font-semibold text-on-surface-variant">
              {rating ? `${rating} / 5 bintang` : "Pilih rating"}
            </span>
          </div>
          <div className="mt-3 flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder="Nama anda (opsyenal)"
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container px-3.5 text-sm text-on-surface outline-none placeholder:text-on-surface-variant/60"
            />
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Kongsi pengalaman anda tentang PokeMondo…"
            className="mt-2 w-full resize-none rounded-xl border border-outline-variant bg-surface-container px-3.5 py-2.5 text-sm leading-relaxed text-on-surface outline-none placeholder:text-on-surface-variant/60"
          />
          {notice && (
            <p role="alert" className="mt-2 rounded-lg bg-error-container/60 px-3 py-1.5 text-[11px] font-semibold text-on-error-container">
              {notice}
            </p>
          )}
          <button
            type="button"
            data-sfx="toggle-on"
            onClick={() => void submit()}
            disabled={sending}
            className="mt-3 h-11 w-full rounded-full font-display text-sm font-bold text-white shadow-e1 transition-transform active:scale-[0.98] disabled:opacity-50"
            style={{ background: "linear-gradient(120deg, #ffc531, #f97316, #f43f5e)" }}
          >
            {sending ? "Menghantar…" : "Hantar Ulasan"}
          </button>
        </div>
      </div>

      {/* Senarai ulasan */}
      <div ref={listRef} className="pokex-scroll mt-4 min-h-0 flex-1 overflow-y-auto pr-1" style={{ scrollbarWidth: "thin" }}>
        {!loaded ? (
          <div className="flex items-center justify-center py-10 text-sm text-on-surface-variant">
            <span className="animate-pulse">Memuatkan ulasan…</span>
          </div>
        ) : reviews.length === 0 ? (
          <div className="mx-auto max-w-md py-10 text-center">
            <span aria-hidden className="text-4xl">💬</span>
            <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
              Belum ada ulasan lagi — jadilah yang pertama memberikan ulasan &amp; rating untuk PokeMondo!
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5 pb-2">
            {reviews.map((rv, i) => (
              <li
                key={rv.id}
                className="anim-rise flex gap-3 rounded-2xl border border-outline-variant/60 p-4 shadow-e1"
                style={{ background: "var(--md-surface-container)", animationDelay: `${Math.min(i, 8) * 0.04}s` }}
              >
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-full font-display text-base font-black text-white shadow-e1"
                  style={{ background: AVATAR_BG[rv.n.charCodeAt(0) % AVATAR_BG.length] }}
                >
                  {(rv.n || "?").trim().charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <p className="truncate font-display text-sm font-extrabold text-on-surface">{rv.n}</p>
                    <span className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((st) => (
                        <Star key={st} filled={st <= rv.r} size={12} />
                      ))}
                    </span>
                    <span className="ml-auto shrink-0 text-[10px] font-semibold text-on-surface-variant">
                      {timeAgo(rv.ts)}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-on-surface">{rv.t}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
