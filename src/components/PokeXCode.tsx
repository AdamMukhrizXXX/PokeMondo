"use client";

import { useEffect, useRef, useState } from "react";
import { askCodeAi, CODE_MODEL_LABEL, CODE_SKILLS, getAiKey } from "../lib/ai";
import { playUiSfx } from "../lib/sound";

type Msg = { role: "user" | "assistant"; content: string; error?: boolean };

const PRESETS = [
  "Buat landing page web Pokémon yang cantik (satu fail HTML lengkap dengan CSS + JS)",
  "Buat REST API Express lengkap: senarai Pokémon, carian, tambah & padam (CRUD)",
  "Buat fungsi JavaScript debounce + throttle lengkap dengan contoh penggunaan",
  "Buat skrip Python scraper senarai Pokémon dari PokéAPI dan simpan ke CSV",
] as const;

const esc = (s: string) => s.replace(/<\/script/gi, "<\\/script");

// Warna gradien bagi setiap cip Skill AI (berkitaran mengikut bilangan skill).
const SKILL_BG = [
  "linear-gradient(120deg, #f43f5e, #f97316)",
  "linear-gradient(120deg, #a855f7, #6366f1)",
  "linear-gradient(120deg, #0ea5e9, #6366f1)",
  "linear-gradient(120deg, #10b981, #0ea5e9)",
  "linear-gradient(120deg, #ffc531, #f97316)",
  "linear-gradient(120deg, #22d3ee, #10b981)",
];

function buildPreviewDoc(text: string): string | null {
  const blocks = [...text.matchAll(/```(\w+)?[ \t]*\n([\s\S]*?)```/g)].map((m) => ({
    lang: (m[1] ?? "").toLowerCase(),
    code: m[2] ?? "",
  }));
  if (!blocks.length) return null;
  const html = blocks.find((b) => b.lang === "html" || /<!doctype|<html[\s>]/i.test(b.code));
  if (html && /<!doctype|<html[\s>]/i.test(html.code)) return html.code.trim();
  const css = blocks.filter((b) => b.lang === "css").map((b) => b.code).join("\n\n");
  const js = blocks.filter((b) => b.lang === "js" || b.lang === "javascript" || b.lang === "ts").map((b) => b.code).join("\n\n");
  if (!html && !css && !js) return null;
  return [
    "<!doctype html><html lang=\"ms\"><head><meta charset=\"utf-8\">",
    "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">",
    "<title>Preview P0keXC0D3</title>",
    css ? `<style>${esc(css)}</style>` : "",
    "</head><body>",
    html ? html.code : "",
    js ? `<script>${esc(js)}<\/script>` : "",
    "</body></html>",
  ].join("\n");
}

// Pecahkan jawapan kepada segmen teks & blok kod untuk dipaparkan dalam kotak hitam.
type Seg = { type: "text"; text: string } | { type: "code"; lang: string; code: string };

function splitSegments(text: string): Seg[] {
  const segs: Seg[] = [];
  const re = /```(\w+)?[ \t]*\n([\s\S]*?)```/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) segs.push({ type: "text", text: text.slice(last, m.index) });
    segs.push({ type: "code", lang: (m[1] ?? "").toLowerCase(), code: (m[2] ?? "").replace(/\n$/, "") });
    last = re.lastIndex;
  }
  if (last < text.length) segs.push({ type: "text", text: text.slice(last) });
  return segs;
}

function CodeBox({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="pkc-codebox my-2">
      <div className="pkc-codebox-head">
        <span className="inline-flex items-center gap-1.5">
          <i aria-hidden className="pkc-codebox-dot" />
          {lang || "kod"}
        </span>
        <button
          type="button"
          data-sfx="click"
          onClick={() => {
            void navigator.clipboard?.writeText(code).then(
              () => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              },
              () => {
                /* abaikan */
              },
            );
          }}
          className="rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors hover:bg-white/10"
        >
          {copied ? "Disalin ✓" : "Salin"}
        </button>
      </div>
      <pre className="pkc-codebox-pre">{code}</pre>
    </div>
  );
}

export default function PokeXCode() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [openPreview, setOpenPreview] = useState(false);
  const [hasKey, setHasKey] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setHasKey(!!getAiKey("xkiro"));
    } catch {
      setHasKey(false);
    }
  }, [msgs.length]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs.length, live]);

  const lastPreview = (() => {
    for (let i = msgs.length - 1; i >= 0; i--) {
      const m = msgs[i];
      if (m.role === "assistant" && !m.error) {
        const doc = buildPreviewDoc(m.content);
        if (doc) return doc;
      }
    }
    return null;
  })();

  const request = async (q: string) => {
    const text = q.trim();
    if (!text || busy) return;
    setHasKey(!!getAiKey("xkiro"));
    if (!getAiKey("xkiro")) {
      playUiSfx("error");
      setMsgs((m) => [
        ...m,
        { role: "user", content: text },
        {
          role: "assistant",
          content:
            "Tiada kunci API xKiro disimpan — buka tab Tetapan, pilih penyedia xKiro dan simpan kunci percuma anda dari https://xkiro.com/dashboard untuk mula menggunakan P0keXC0D3.",
          error: true,
        },
      ]);
      return;
    }
    const next: Msg[] = [...msgs, { role: "user", content: text }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    setLive("");
    try {
      const { text: answer } = await askCodeAi(next.map(({ role, content }) => ({ role, content })), {
        onDelta: (chunk) => setLive((prev) => (prev ?? "") + chunk),
      });
      setMsgs((m) => [...m, { role: "assistant", content: answer }]);
      playUiSfx("success");
    } catch (e) {
      const msg = (e as Error).message || "ralat tidak diketahui";
      setMsgs((m) => [...m, { role: "assistant", content: `P0keXC0D3 gagal menjawab — ${msg}`, error: true }]);
      playUiSfx("error");
    } finally {
      setLive(null);
      setBusy(false);
    }
  };

  const openBlob = (doc: string) => {
    const blob = new Blob([doc], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  return (
    <div
      className="anim-rise mt-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[2rem] border border-outline-variant/70 shadow-e2"
      style={{ background: "color-mix(in srgb, var(--md-surface-container-low) 72%, transparent)" }}
    >
      {/* Pengepala */}
      <div className="flex shrink-0 flex-wrap items-center gap-3 p-4 pb-2">
        <span aria-hidden className="pkc-orb relative grid size-12 shrink-0 place-items-center rounded-2xl shadow-e1">
          <span className="pkc-halo" />
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="pkc-art">
            <defs>
              <linearGradient id="pkc-top" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ff5f6d" />
                <stop offset="0.55" stopColor="#ff9800" />
                <stop offset="1" stopColor="#ffc531" />
              </linearGradient>
              <linearGradient id="pkc-code" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#7dd3fc" />
                <stop offset="1" stopColor="#c4b5fd" />
              </linearGradient>
            </defs>
            {/* Pokeball — berayun hidup */}
            <g className="pkc-ball">
              <circle cx="11.5" cy="20.5" r="7.7" fill="#f8fbff" />
              <path d="M3.8 20.5a7.7 7.7 0 0 1 15.4 0Z" fill="url(#pkc-top)" />
              <path d="M3.8 20.5h15.4" stroke="#1e293b" strokeOpacity="0.6" strokeWidth="1.5" />
              <circle cx="11.5" cy="20.5" r="7.7" stroke="#1e293b" strokeOpacity="0.6" strokeWidth="1.4" fill="none" />
              <circle cx="11.5" cy="20.5" r="2.5" fill="#ffffff" stroke="#1e293b" strokeOpacity="0.6" strokeWidth="1.3" />
              <circle cx="11.5" cy="20.5" r="1" fill="url(#pkc-top)" />
            </g>
            {/* Ikon kod </> — berdenyut hidup */}
            <g className="pkc-code">
              <path
                d="M22.4 6.4 19.4 9.6l3 3.2M28.4 6.4l3 3.2-3 3.2"
                stroke="url(#pkc-code)"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M26.1 4.9 24.6 14.3" stroke="#e879f9" strokeWidth="1.7" strokeLinecap="round" />
            </g>
          </svg>
          <i className="pkc-spark pkc-spark-a" />
          <i className="pkc-spark pkc-spark-b" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-extrabold tracking-tight text-on-surface sm:text-2xl">
            <span
              className="pokex-gradient-text"
              style={{ backgroundImage: "linear-gradient(120deg, #a855f7, #6366f1)" }}
            >
              P0keXC0D3
            </span>
          </h2>
          <p className="text-[11px] leading-snug text-on-surface-variant">
            ChatAI penjana kod Backend / Frontend &amp; lain-lain — API xKiro · model {CODE_MODEL_LABEL}
          </p>
        </div>
        <button
          type="button"
          data-sfx="click"
          onClick={() => {
            if (!lastPreview) return;
            setPreview(lastPreview);
            setOpenPreview(true);
          }}
          disabled={!lastPreview}
          className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 font-display text-xs font-bold text-on-primary shadow-e1 transition-transform active:scale-95 disabled:opacity-40"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          Preview Web
        </button>
      </div>

      {/* Sembang */}
      <div ref={scrollRef} className="pokex-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
        {!msgs.length && !live && (
          <div className="anim-rise mx-auto max-w-2xl py-6 text-center">
            <p className="text-[15px] leading-7 text-on-surface-variant">
              Saya P0keXC0D3 — hantar permintaan kod dan saya akan tulis kod lengkap yang boleh
              jalan terus. Gunakan butang <b>Preview Web</b> untuk prapapar hasil web secara langsung.
            </p>
            <div className="mt-5">
              <p className="font-display text-[10px] font-black uppercase tracking-[0.18em] text-on-surface-variant">
                Skill AI
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                {CODE_SKILLS.map((sk, i) => (
                  <span
                    key={sk.label}
                    title={sk.desc}
                    className="pkc-skill anim-rise inline-flex cursor-default items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-[11px] font-bold text-white shadow-e1 transition-transform hover:scale-105"
                    style={{ background: SKILL_BG[i % SKILL_BG.length], animationDelay: `${0.06 * i + 0.05}s` }}
                  >
                    <span aria-hidden>{sk.icon}</span>
                    {sk.label}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  data-sfx="click"
                  onClick={() => void request(p)}
                  className="rounded-2xl border border-outline-variant/70 bg-surface-container/70 p-3 text-left text-[11px] font-semibold leading-snug text-on-surface transition-colors hover:bg-surface-container"
                >
                  {p}
                </button>
              ))}
            </div>
            {!hasKey && (
              <p className="mt-4 rounded-xl bg-tertiary-container/70 px-3 py-2 text-[11px] font-semibold text-on-tertiary-container">
                Kunci API xKiro belum disimpan — buka tab Tetapan untuk memasangnya (percuma di xkiro.com/dashboard).
              </p>
            )}
          </div>
        )}

        {msgs.map((m, i) => (
          <div key={i} className="anim-rise mb-5">
            {m.role === "user" ? (
              <div className="flex justify-end">
                <div
                  className="max-w-[85%] rounded-3xl px-5 py-3 text-[15px] leading-7 whitespace-pre-wrap text-on-primary shadow-e1"
                  style={{ background: "linear-gradient(135deg, var(--md-primary), var(--md-tertiary))" }}
                >
                  {m.content}
                </div>
              </div>
            ) : m.error ? (
              <div className="rounded-2xl border border-error/40 bg-error-container/60 px-4 py-3 text-[14px] leading-7 text-on-error-container">
                {m.content}
              </div>
            ) : (
              <div className="text-[15px] leading-7 text-on-surface">
                <div className="whitespace-pre-wrap">
                  {splitSegments(m.content).map((seg, j) =>
                    seg.type === "code" ? (
                      <CodeBox key={j} lang={seg.lang} code={seg.code} />
                    ) : (
                      <span key={j}>{seg.text}</span>
                    ),
                  )}
                </div>
                {buildPreviewDoc(m.content) && (
                  <div className="mt-3">
                    <button
                      type="button"
                      data-sfx="click"
                      onClick={() => {
                        const doc = buildPreviewDoc(m.content);
                        if (doc) {
                          setPreview(doc);
                          setOpenPreview(true);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-display text-xs font-bold text-white shadow-e1 transition-transform active:scale-95"
                      style={{ background: "linear-gradient(120deg, #a855f7, #6366f1)" }}
                    >
                      Preview Web
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {live !== null && (
          <div className="mb-5 text-[15px] leading-7 text-on-surface">
            {live ? (
              <span className="pokex-caret whitespace-pre-wrap">{live}</span>
            ) : (
              <span className="animate-pulse text-on-surface-variant">P0keXC0D3 sedang menulis kod…</span>
            )}
          </div>
        )}
        {/* Auto-detect Preview Web — dikesan secara semulajadi selepas jawapan selesai */}
        {lastPreview && !busy && (
          <div className="anim-rise mx-auto mb-5 w-full max-w-3xl px-1">
            <div className="pkc-autopreview overflow-hidden rounded-2xl">
              <div className="flex items-center gap-2 border-b border-white/10 bg-black/60 px-3.5 py-2">
                <span aria-hidden className="inline-flex items-center gap-1.5 font-display text-[11px] font-bold text-white">
                  <i aria-hidden className="pkc-autopreview-dot" />
                  Preview Web dikesan secara automatik
                </span>
                <div className="ml-auto flex gap-1.5">
                  <button
                    type="button"
                    data-sfx="click"
                    onClick={() => {
                      setPreview(lastPreview);
                      setOpenPreview(true);
                    }}
                    className="rounded-full px-3 py-1 font-display text-[10px] font-bold text-white transition-transform active:scale-95"
                    style={{ background: "linear-gradient(120deg, #a855f7, #6366f1)" }}
                  >
                    Buka penuh
                  </button>
                  <button
                    type="button"
                    data-sfx="click"
                    onClick={() => openBlob(lastPreview)}
                    className="rounded-full border border-white/20 px-3 py-1 font-display text-[10px] font-bold text-white/90 transition-colors hover:bg-white/10"
                  >
                    Tab baharu
                  </button>
                </div>
              </div>
              <iframe
                title="Pratonton automatik P0keXC0D3"
                srcDoc={lastPreview}
                sandbox="allow-scripts allow-modals allow-popups allow-forms"
                className="h-56 w-full bg-white"
              />
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Input — pil terapung gaya ChatGPT */}
      <div className="shrink-0 px-4 pb-4 pt-1 sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          <div className="pkc-composer flex items-end gap-2 rounded-[1.75rem] border border-outline-variant/70 bg-surface-container px-4 py-2 shadow-e3 transition-colors focus-within:border-primary/60">
            <textarea
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                const el = e.target as HTMLTextAreaElement;
                el.style.height = "auto";
                el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void request(input);
                }
              }}
              rows={1}
              placeholder={busy ? "P0keXC0D3 sedang menjawab…" : "Minta P0keXC0D3 tulis kod…"}
              disabled={busy}
              className="max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-6 text-on-surface outline-none placeholder:text-on-surface-variant/70 disabled:opacity-60"
            />
            <button
              type="button"
              data-sfx={busy ? undefined : "click"}
              onClick={() => void request(input)}
              disabled={busy || !input.trim()}
              className="mb-0.5 grid size-10 shrink-0 place-items-center rounded-full text-white shadow-e1 transition-transform active:scale-95 disabled:opacity-40"
              style={{ background: "linear-gradient(135deg, #a855f7, #6366f1)" }}
              aria-label="Hantar"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 19V5m0 0-6 6m6-6 6 6" />
              </svg>
            </button>
          </div>
          <p className="mt-1.5 text-center text-[10px] font-medium text-on-surface-variant/70">
            P0keXC0D3 boleh membuat kesilapan — semak semula kod penting.
          </p>
        </div>
      </div>

      {/* Modal prapapar */}
      {openPreview && preview && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setOpenPreview(false)}
          role="presentation"
        >
          <div
            className="anim-rise flex h-[90svh] w-full max-w-5xl flex-col overflow-hidden rounded-[1.5rem] border border-outline-variant shadow-e3"
            style={{ background: "var(--md-surface-container-low)" }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Preview Web P0keXC0D3"
          >
            <div className="flex shrink-0 items-center gap-3 border-b border-outline-variant/60 px-4 py-3">
              <span aria-hidden className="size-3 rounded-full" style={{ background: "linear-gradient(135deg, #a855f7, #6366f1)" }} />
              <p className="font-display text-sm font-bold text-on-surface">Preview Web — P0keXC0D3</p>
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  data-sfx="click"
                  onClick={() => openBlob(preview)}
                  className="rounded-full border border-outline-variant px-4 py-1.5 font-display text-[11px] font-bold text-on-surface-variant transition-colors hover:bg-surface-container"
                >
                  Buka tab baharu
                </button>
                <button
                  type="button"
                  data-sfx="close"
                  onClick={() => setOpenPreview(false)}
                  className="rounded-full bg-primary px-4 py-1.5 font-display text-[11px] font-bold text-on-primary transition-transform active:scale-95"
                >
                  Tutup
                </button>
              </div>
            </div>
            <iframe
              title="Preview Web P0keXC0D3"
              srcDoc={preview}
              sandbox="allow-scripts allow-modals allow-popups allow-forms"
              className="h-full w-full flex-1 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
