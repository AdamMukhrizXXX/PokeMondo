"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { BasicPokemon } from "../lib/pokemon";
import {
  CODE_MODEL_LABEL,
  askAi,
  datasetSummary,
  getAiKey,
  getAiModel,
  getAiProvider,
  PROVIDERS,
  setAiKey,
  setAiModel,
  setAiProvider,
  PRO_THINK_SECONDS,
  type AiProvider,
} from "../lib/ai";
import { playUiSfx } from "../lib/sound";
import { useT } from "../lib/i18n";
import { pokexClosedNow, pokexDaysLeft, pokexReopenDate } from "../lib/pokex-status";
import PokeXCode from "./PokeXCode";

type Msg = {
  role: "user" | "assistant";
  content: string;
  error?: boolean;
  via?: string;
  reasoning?: string;
};

type TestState = { status: "idle" | "testing" | "ok" | "fail"; note: string };

const PRESETS = [
  "Ringkaskan keseluruhan Pokédex ini",
  "Analisis jenis paling dominan dan mengapa",
  "Bandingkan sembilan generasi ini",
  "Cadangkan 6 Pokémon untuk pasukan seimbang",
] as const;

function XMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  // Setiap salinan ikon perlu id gradien SVG unik — id pendua (pm-x-a/pm-x-b) menyebabkan
  // pelayar selesaikan url(#id) ke salinan pertama dalam DOM; jika salinan itu di dalam
  // subtree display:none, gradien gagal dilukis dan ikon "hilang" bergantung tab/keadaan.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gidA = `pm-x-a-${uid}`;
  const gidB = `pm-x-b-${uid}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`pokex-x-live ${className}`}
      aria-hidden
    >
      <defs>
        <linearGradient id={gidA} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2dd4bf" />
          <stop offset="1" stopColor="#0ea5e9" />
        </linearGradient>
        <linearGradient id={gidB} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc531" />
          <stop offset="1" stopColor="#ff9800" />
        </linearGradient>
      </defs>
      <path
        d="M19 4.5C14.5 9 8 15 4.8 19.2c2.6 1.8 5.6 1.6 7.7.4"
        stroke={`url(#${gidB})`}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M5 4.5C8.5 10.5 13.5 16.5 19 19.5"
        stroke={`url(#${gidA})`}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M12 9.6 14.4 12 12 14.4 9.6 12Z" fill="#ffffff" className="pokex-x-gem" />
    </svg>
  );
}

function renderRich(text: string): React.ReactNode[] {
  return text.split(/(\*\*\*[^*\n]+\*\*\*|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).map((tok, i) => {
    if (tok.startsWith("***") && tok.endsWith("***") && tok.length > 6) {
      return (
        <strong key={i} className="font-display text-[1.08em] font-extrabold italic text-on-surface">
          {tok.slice(3, -3)}
        </strong>
      );
    }
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
      return (
        <strong key={i} className="font-display text-[1.06em] font-extrabold text-on-surface">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2) {
      return (
        <em key={i} className="font-semibold italic text-on-surface">
          {tok.slice(1, -1)}
        </em>
      );
    }
    return tok;
  });
}

export default function PokeXSection({ list }: { list: BasicPokemon[] }) {
  const [tab, setTab] = useState<"chat" | "code" | "tetapan">("chat");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [provider, setProvider] = useState<AiProvider>("openrouter");
  const [model, setModel] = useState("");
  const [keyField, setKeyField] = useState("");
  const [keyStatus, setKeyStatus] = useState<Record<AiProvider, boolean>>({
    openrouter: false,
    groq: false,
    xkiro: false,
  });
  const [test, setTest] = useState<TestState>({ status: "idle", note: "" });
  const [pro, setPro] = useState(false);
  const [thinkSec, setThinkSec] = useState(0);
  const [live, setLive] = useState<{ content: string; reasoning: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const tr = useT();

  useEffect(() => {
    const p = getAiProvider();
    setProvider(p);
    setModel(getAiModel(p));
    setKeyStatus({
      openrouter: !!getAiKey("openrouter"),
      groq: !!getAiKey("groq"),
      xkiro: !!getAiKey("xkiro"),
    });
    const id = window.setTimeout(() => playUiSfx("pokex"), 260);
    return () => window.clearTimeout(id);
  }, []);

  const saveKey = () => {
    const v = keyField.trim();
    setAiKey(provider, v);
    setKeyStatus((s) => ({ ...s, [provider]: !!v }));
    setKeyField("");
  };

  const clearKey = () => {
    setAiKey(provider, "");
    setKeyStatus((s) => ({ ...s, [provider]: false }));
  };

  const runApiTest = async () => {
    if (test.status === "testing") return;
    setTest({ status: "testing", note: `Menguji ${PROVIDERS[provider].label}…` });
    const start = performance.now();
    let chars = 0;
    try {
      const { via } = await askAi(
        [{ role: "user", content: "Balas dengan satu perkataan sahaja: OK" }],
        "",
        {
          onDelta: (c) => {
            chars += c.length;
            setTest({ status: "testing", note: `Menerima data langsung… ${chars} aksara` });
          },
        },
      );
      const ms = Math.round(performance.now() - start);
      const label =
        via === provider ? PROVIDERS[via].label : `${PROVIDERS[via].label} (sandaran)`;
      setTest({ status: "ok", note: `Berjaya — ${label}, ${ms} ms, ${chars} aksara langsung` });
    } catch (e) {
      const msg = (e as Error).message;
      setTest({
        status: "fail",
        note:
          msg === "NO_KEY"
            ? "Gagal — tiada kunci API disimpan"
            : `Gagal — ${msg}`,
      });
    }
  };

  const request = async (text: string) => {
    if (busy || !text) return;
    const history = [...msgs, { role: "user" as const, content: text }];
    setMsgs(history);
    setInput("");
    setBusy(true);
    setThinkSec(0);
    setLive({ content: "", reasoning: "" });
    try {
      const { text: answer, via, reasoning } = await askAi(
        history.map(({ role, content }) => ({ role, content })),
        datasetSummary(list),
        {
          pro: pro && provider === "openrouter",
          onDelta: (c) => setLive((l) => (l ? { ...l, content: l.content + c } : l)),
          onReason: (r) => setLive((l) => (l ? { ...l, reasoning: l.reasoning + r } : l)),
        },
      );
      const viaLabel =
        via === provider ? PROVIDERS[via].label : `${PROVIDERS[via].label} (sandaran)`;
      setMsgs((m) => [
        ...m,
        {
          role: "assistant",
          content: answer,
          via: viaLabel,
          reasoning: reasoning || undefined,
        },
      ]);
    } catch (e) {
      const msg = (e as Error).message;
      const detail =
        msg === "NO_KEY"
          ? tr("px.noKey")
          : tr("px.err").replace("{m}", msg);
      setMsgs((m) => [...m, { role: "assistant", content: detail, error: true }]);
    }
    setLive(null);
    setBusy(false);
    requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  };

  useEffect(() => {
    try {
      setPro(localStorage.getItem("md-ai-pro") === "on");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!busy) return;
    const id = window.setInterval(() => setThinkSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [busy]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [live]);

  const togglePro = () => {
    const next = !pro;
    setPro(next);
    try {
      localStorage.setItem("md-ai-pro", next ? "on" : "off");
    } catch {
      /* ignore */
    }
  };

  const proActive = pro && provider === "openrouter";

  const closed = pokexClosedNow();
  const [reopen, setReopen] = useState<{ days: number; date: string } | null>(null);
  useEffect(() => {
    if (!closed) return;
    setReopen({ days: pokexDaysLeft(), date: pokexReopenDate() });
  }, [closed]);

  if (closed) {
    return (
      <section
        aria-label="PokeX — ditutup sementara"
        className="relative mx-auto flex min-h-svh w-full max-w-5xl flex-col px-5 pb-10 pt-24 sm:px-8"
      >
        <div className="anim-rise flex shrink-0 items-center gap-4" style={{ animationDelay: "0.05s" }}>
          <span
            className="px-icon relative grid size-14 shrink-0 place-items-center rounded-[1.4rem] shadow-e2"
            style={{ background: "linear-gradient(135deg, #64748b, #334155)" }}
          >
            <XMark size={32} />
            <span aria-hidden className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-[#e3350d] font-display text-[10px] font-black text-white shadow-e1">×</span>
          </span>
          <div>
            <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              <span className="pokex-gradient-text">PokeX</span>
            </h1>
            <p className="mt-0.5 text-sm leading-snug text-on-surface-variant">
              {tr("px.closedSub")}
            </p>
          </div>
        </div>

        <div
          className="anim-rise mx-auto mt-10 w-full max-w-xl rounded-[1.75rem] border border-outline-variant p-8 text-center shadow-e2"
          style={{ background: "var(--md-surface-container-low)", animationDelay: "0.1s" }}
        >
          <span
            aria-hidden
            className="mx-auto grid size-16 place-items-center rounded-full"
            style={{ background: "color-mix(in srgb, var(--md-surface-container-high) 85%, transparent)" }}
          >
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="text-on-surface-variant" aria-hidden>
              <circle cx="12" cy="12" r="9" />
              <path d="M10 9.5v5m0-5h3.2a1.8 1.8 0 1 1 0 3.6H10m0 0h3.6a1.8 1.8 0 1 1 0 3.6H10" />
            </svg>
          </span>
          <h2 className="mt-4 font-display text-xl font-extrabold tracking-tight text-on-surface">
            {tr("px.closed")}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-on-surface-variant">
            {tr("px.closedDesc")}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-tertiary-container px-3.5 py-1.5 font-display text-xs font-bold text-on-tertiary-container">
              <i aria-hidden className="size-1.5 rounded-full bg-[#00a878]" />
              {reopen ? tr("px.reopen").replace("{d}", reopen.date) : "…"}
            </span>
            {reopen && reopen.days > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-3.5 py-1.5 font-display text-xs font-bold text-on-secondary-container">
                {tr("px.days").replace("{n}", String(reopen.days))}
              </span>
            )}
          </div>
          <p className="mt-6 text-[11px] leading-relaxed text-on-surface-variant">
            {tr("px.closedFoot")}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="PokeX — analisis Pokémon dengan AI"
      className="relative mx-auto flex h-svh w-full max-w-6xl flex-col overflow-hidden px-5 pb-6 pt-20 sm:px-8"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-10 top-14 hidden opacity-[0.055] select-none sm:block"
      >
        <XMark size={280} />
      </span>

      <div className="anim-rise flex shrink-0 items-center gap-4" style={{ animationDelay: "0.05s" }}>
        <span
          className="px-icon relative grid size-14 shrink-0 place-items-center rounded-[1.4rem] shadow-e2"
          style={{ background: "linear-gradient(135deg, #0d9488, #0369a1)" }}
        >
          <XMark size={32} />
          <span aria-hidden className="px-ring" />
          <span aria-hidden className="absolute -right-1 -top-1">
            <svg width="14" height="14" viewBox="0 0 24 24" className="nv-twinkle" aria-hidden>
              <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#ffc531" />
            </svg>
          </span>
        </span>
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            <span className="pokex-gradient-text">PokeX</span>
          </h1>
          <p className="mt-0.5 text-sm leading-snug text-on-surface-variant">
            Analisis semua Pokémon dengan AI sebenar — kunci anda sendiri, tanpa pelayan perantara
          </p>
        </div>
        {(keyStatus.openrouter || keyStatus.groq || keyStatus.xkiro) && (
          <span className="ml-auto hidden rounded-full bg-secondary-container px-3 py-1 font-display text-[11px] font-bold text-on-secondary-container sm:block">
            {tr("px.keyActive")}
          </span>
        )}
      </div>

      <div
        className="anim-rise mt-2.5 flex flex-wrap items-center gap-2"
        style={{ animationDelay: "0.09s" }}
      >
        <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant/70 bg-surface-container/70 px-3 py-1 text-[11px] font-semibold text-on-surface-variant">
          <i aria-hidden className="size-1.5 rounded-full bg-[#00a878]" />
          AI sebenar
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant/70 bg-surface-container/70 px-3 py-1 text-[11px] font-semibold text-on-surface-variant">
          <i aria-hidden className="size-1.5 rounded-full bg-[#ffc531]" />
          Kunci anda sendiri
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant/70 bg-surface-container/70 px-3 py-1 text-[11px] font-semibold text-on-surface-variant">
          <i aria-hidden className="size-1.5 rounded-full bg-[#0ea5e9]" />
          3 penyedia • sandaran automatik
        </span>
      </div>

      <div className="anim-rise mt-4 flex shrink-0 gap-1.5 rounded-full border border-outline-variant/70 bg-surface-low/85 p-1 shadow-e1 backdrop-blur-md sm:w-fit" style={{ animationDelay: "0.12s" }}>
        {(["Sembang", "P0keXC0D3", "Tetapan"] as const).map((lbl) => {
          const active =
            lbl === "Sembang" ? tab === "chat" : lbl === "P0keXC0D3" ? tab === "code" : tab === "tetapan";
          return (
            <button
              key={lbl}
              type="button"
              data-sfx="click"
              onClick={() => setTab(lbl === "Sembang" ? "chat" : lbl === "P0keXC0D3" ? "code" : "tetapan")}
              aria-pressed={active}
              className={`h-9 flex-1 rounded-full px-4 font-display text-xs font-bold transition-colors sm:flex-none sm:px-6 ${
                active
                  ? "bg-primary text-on-primary shadow-e1"
                  : "text-on-surface-variant hover:bg-surface-container"
              }`}
            >
              {lbl === "Sembang" ? tr("px.chat") : lbl === "P0keXC0D3" ? lbl : tr("px.set")}
            </button>
          );
        })}
      </div>

      {tab === "tetapan" ? (
        <div
          className="pokex-scroll pokex-spotlight anim-rise mt-4 flex min-h-0 flex-1 flex-col overflow-y-auto rounded-[1.75rem] border border-outline-variant p-6 shadow-e3"
          style={{ background: "var(--md-surface-container-low)", animationDelay: "0.18s" }}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.setProperty("--spot-x", `${((e.clientX - r.left) / r.width) * 100}%`);
            e.currentTarget.style.setProperty("--spot-y", `${((e.clientY - r.top) / r.height) * 100}%`);
          }}
        >
          <label className="text-xs font-bold text-on-surface-variant">Penyedia AI</label>
          <select
            value={provider}
            onChange={(e) => {
              const next = e.target.value as AiProvider;
              setProvider(next);
              setAiProvider(next);
              setModel(getAiModel(next));
              setKeyField("");
            }}
            className="mt-1 h-11 w-full rounded-xl border border-outline-variant bg-surface-container px-3 text-sm text-on-surface outline-none"
          >
            {(Object.keys(PROVIDERS) as AiProvider[]).map((p) => (
              <option key={p} value={p}>
                {PROVIDERS[p].label}
              </option>
            ))}
          </select>
          <p className="mt-2 text-[11px] leading-relaxed text-on-surface-variant">
            Jika penyedia pilihan gagal (HTTP / had kadar), PokeX mencuba penyedia satunya secara
            automatik.
          </p>

          <label className="mt-4 block text-xs font-bold text-on-surface-variant">Model</label>
          <input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            onBlur={() => setAiModel(provider, model)}
            placeholder={PROVIDERS[provider].model}
            className="mt-1 h-11 w-full rounded-xl border border-outline-variant bg-surface-container px-3 font-mono text-xs text-on-surface outline-none"
          />

          <label className="mt-4 block text-xs font-bold text-on-surface-variant">
            Kunci API {PROVIDERS[provider].label}{" "}
            {keyStatus[provider] ? "(tersimpan)" : "(diperlukan)"}
          </label>
          <input
            type="password"
            value={keyField}
            onChange={(e) => setKeyField(e.target.value)}
            placeholder={PROVIDERS[provider].keyHint}
            className="mt-1 h-11 w-full rounded-xl border border-outline-variant bg-surface-container px-3 font-mono text-xs text-on-surface outline-none"
          />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              data-sfx="toggle-on"
              onClick={saveKey}
              className="h-10 flex-1 rounded-full bg-primary font-display text-xs font-bold text-on-primary transition-transform active:scale-95"
            >
              Simpan kunci
            </button>
            <button
              type="button"
              data-sfx="close"
              onClick={clearKey}
              disabled={!keyStatus[provider]}
              className="h-10 rounded-full border border-outline-variant px-5 font-display text-xs font-bold text-on-surface-variant transition-colors hover:bg-surface-container disabled:opacity-40"
            >
              Padam
            </button>
          </div>

          {/* Model khas PokeXCode — khusus untuk P0keXC0D3 sahaja, bukan untuk PokeX sembang */}
          <div
            className="mt-5 rounded-2xl border border-outline-variant/70 p-4"
            style={{ background: "linear-gradient(135deg, color-mix(in srgb, #a855f7 9%, transparent), color-mix(in srgb, #0ea5e9 7%, transparent))" }}
          >
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className="grid size-6 shrink-0 place-items-center rounded-lg"
                style={{ background: "linear-gradient(135deg, #a855f7, #6366f1)" }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path d="M9 7.5 4.5 12 9 16.5M15 7.5 19.5 12 15 16.5" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <p className="font-display text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                Model PokeXCode
              </p>
              <span className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-display text-[10px] font-bold text-white" style={{ background: "linear-gradient(120deg, #a855f7, #6366f1)" }}>
                Khusus PokeXCode
              </span>
            </div>
            <input
              value={CODE_MODEL_LABEL}
              readOnly
              aria-label="Model PokeXCode"
              className="mt-2.5 h-10 w-full rounded-xl border border-outline-variant bg-surface-container px-3 font-mono text-xs font-bold text-on-surface outline-none"
            />
            <p className="mt-2 text-[11px] leading-relaxed text-on-surface-variant">
              Model ini <b>khusus untuk PokeXCode (P0keXC0D3) sahaja</b> — PokeX sembang tidak boleh
              menggunakannya dan ia tidak menyertai auto-detect / sandaran automatik penyedia. Kunci
              xKiro yang disimpan di atas turut digunakan oleh PokeXCode.
            </p>
          </div>

          <div className="mt-5 rounded-2xl border border-outline-variant/70 bg-surface-container/60 p-4">
            <p className="font-display text-xs font-bold uppercase tracking-widest text-on-surface-variant">
              {tr("px.testReal")}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-on-surface-variant">
              Hantar satu permintaan kecil ke {PROVIDERS[provider].label} — jika gagal, sandaran
              automatik mencuba penyedia satunya.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                data-sfx="click"
                onClick={() => void runApiTest()}
                disabled={test.status === "testing"}
                className="h-10 shrink-0 rounded-full bg-secondary-container px-5 font-display text-xs font-bold text-on-secondary-container transition-transform active:scale-95 disabled:opacity-50"
              >
                {test.status === "testing" ? tr("px.testing") : tr("px.test")}
              </button>
              {test.status !== "idle" && (
                <p
                  role={test.status === "fail" ? "alert" : "status"}
                  className={`text-xs font-semibold ${
                    test.status === "testing"
                      ? "animate-pulse text-on-surface-variant"
                      : test.status === "ok"
                        ? "text-[#00a878]"
                        : "text-[var(--md-error)]"
                  }`}
                >
                  {test.note}
                </p>
              )}
            </div>
          </div>

          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-on-surface-variant">
            <span>Kunci OpenRouter: {keyStatus.openrouter ? "tersimpan ✓" : "tiada"}</span>
            <span>Kunci Groq: {keyStatus.groq ? "tersimpan ✓" : "tiada"}</span>
            <span>Kunci xKiro: {keyStatus.xkiro ? "tersimpan ✓" : "tiada"}</span>
          </p>
          <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">
            Kunci disimpan <b>hanya dalam pelayar anda</b> (localStorage) dan dihantar terus ke
            penyedia pilihan — tidak melalui pelayan laman. Kunci percuma:{" "}
            <a
              href={PROVIDERS[provider].keyUrl}
              target="_blank"
              rel="noreferrer"
              data-sfx="click"
              className="font-semibold text-primary underline underline-offset-2"
            >
              {PROVIDERS[provider].label}
            </a>
          </p>
        </div>
      ) : tab === "code" ? (
        <PokeXCode />
      ) : (
        <div
          className="anim-rise mt-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[2rem] border border-outline-variant/70 shadow-e2"
          style={{ background: "color-mix(in srgb, var(--md-surface-container-low) 72%, transparent)" }}
        >
          <div className="flex shrink-0 items-center gap-2.5 px-3 pb-1 pt-3">
            <XMark size={20} />
            <p className="font-display text-base font-extrabold text-on-surface">{tr("px.chatTitle")}</p>
            <span className="ml-auto rounded-full bg-secondary-container px-3 py-1 text-[11px] font-bold text-on-secondary-container">
              {PROVIDERS[getAiProvider()].label}
            </span>
          </div>

          <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pt-3 sm:px-6">
            <button
              type="button"
              data-sfx="click"
              onClick={() => void request("Analisis keseluruhan set 1,025 Pokémon berdasarkan statistik dataset yang diberikan — ringkaskan penemuan utama dalam poin: taburan jenis, taburan generasi, dan gabungan dwi-jenis paling menonjol.")}
              disabled={busy || list.length === 0}
              className="h-10 w-full rounded-full bg-primary font-display text-[13px] font-bold text-on-primary shadow-e1 transition-transform active:scale-95 disabled:opacity-40"
            >
              Analisis Semua Pokémon (1,025)
            </button>

            <div className="mt-2 flex items-center gap-2.5 rounded-2xl border border-outline-variant/70 bg-surface-container/60 px-3.5 py-2">
              <button
                type="button"
                data-sfx="toggle-on"
                onClick={togglePro}
                disabled={provider !== "openrouter"}
                aria-pressed={proActive}
                aria-label="Pro Thinking (khusus OpenRouter)"
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${
                  proActive ? "bg-primary" : "bg-surface-container-highest"
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute top-0.5 size-6 rounded-full bg-white shadow-e1 transition-all ${
                    proActive ? "left-[1.375rem]" : "left-0.5"
                  }`}
                />
              </button>
              <div className="min-w-0">
                <p className="font-display text-xs font-extrabold text-on-surface">
                  Pro Thinking
                  <span className="ml-1.5 rounded-full bg-tertiary-container px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-on-tertiary-container">
                    OpenRouter sahaja
                  </span>
                </p>
                <p className="text-[10px] leading-snug text-on-surface-variant">
                  {provider !== "openrouter"
                    ? "Tukar penyedia ke OpenRouter dalam Tetapan untuk aktifkan."
                    : `Fikir mendalam ${PRO_THINK_SECONDS} saat dengan reasoning effort tinggi.`}
                </p>
              </div>
            </div>
          </div>

          <div ref={scrollRef} className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pt-3 sm:px-6">
            <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col">
            {msgs.length === 0 && !busy && (
              <div className="my-auto flex flex-col items-center justify-center gap-2 py-8 text-center">
                <span className="grid size-12 place-items-center rounded-full bg-surface-container">
                  <XMark size={26} />
                </span>
                <p className="max-w-md text-sm leading-relaxed text-on-surface-variant">
                  Tanya apa sahaja tentang Pokémon — statistik Pokédex (jenis, generasi, dwi-jenis)
                  dihantar bersama setiap soalan sebagai konteks.
                </p>
              </div>
            )}
            {msgs.map((m, i) => (
              <div
                key={i}
                className={`mb-4 flex items-end gap-2.5 ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {m.role === "assistant" && (
                  <span
                    aria-hidden
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-container-high shadow-e1"
                  >
                    <XMark size={17} />
                  </span>
                )}
                <div
                  className={`flex min-w-0 flex-1 flex-col ${
                    m.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <p
                    role={m.error ? "alert" : undefined}
                    className={`whitespace-pre-wrap leading-7 ${
                      m.role === "user"
                        ? "rounded-3xl px-5 py-3 text-[15px] text-on-primary shadow-e1"
                        : m.error
                          ? "rounded-2xl border bg-error-container/60 px-4 py-3 text-[14px] text-on-error-container"
                          : "px-1 text-[15px] text-on-surface"
                    }`}
                    style={
                      m.error
                        ? { borderColor: "var(--md-error)" }
                        : m.role === "user"
                          ? { background: "linear-gradient(135deg, var(--md-primary), var(--md-tertiary))" }
                          : undefined
                    }
                  >
                    {renderRich(m.content)}
                  </p>
                  {m.role === "assistant" && m.via && (
                    <span className="mt-1 px-1 text-[10px] font-semibold text-on-surface-variant">
                      via {m.via}
                    </span>
                  )}
                  {m.role === "assistant" && m.reasoning && (
                    <details className="mt-1 w-full rounded-xl border border-outline-variant/70 bg-surface-container/60 px-3 py-2">
                      <summary className="cursor-pointer font-display text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                        Proses pemikiran Pro
                      </summary>
                      <p className="mt-1.5 whitespace-pre-wrap text-[11px] leading-relaxed text-on-surface-variant">
                        {m.reasoning}
                      </p>
                    </details>
                  )}
                </div>
              </div>
            ))}
            {live && (live.content || live.reasoning) && (
              <div className="mb-3 flex items-end justify-start gap-2" role="status" aria-live="polite">
                <span
                  aria-hidden
                  className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-container-high shadow-e1"
                >
                  <XMark size={15} />
                </span>
                <div className="flex max-w-[88%] flex-col items-start">
                  {live.content && (
                    <p className="pokex-caret whitespace-pre-wrap px-1 text-[15px] leading-7 text-on-surface">
                      {renderRich(live.content)}
                    </p>
                  )}
                  {live.reasoning && (
                    <p
                      className={`whitespace-pre-wrap px-1 text-[11px] italic leading-relaxed text-on-surface-variant/80 ${
                        live.content ? "mt-1 max-h-24 overflow-hidden" : "max-h-32 overflow-hidden"
                      }`}
                    >
                      {live.reasoning}
                    </p>
                  )}
                </div>
              </div>
            )}
            {busy && !live?.content && (
              <div className="mb-3 flex justify-start" role="status" aria-live="polite">
                <div
                  className={`rounded-2xl border px-4 py-3 shadow-e1 ${
                    proActive
                      ? "w-full border-primary/40 bg-surface-container"
                      : "border-outline-variant bg-surface-container"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="pokex-think-dots" aria-hidden>
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="pokex-shiny font-display text-[13px] font-bold">
                      {proActive ? "PokeX Pro Thinking" : "PokeX sedang berfikir"}
                    </span>
                    <span
                      className="pokex-think-words text-[11px] font-semibold text-on-surface-variant"
                      aria-hidden
                    >
                      <em>menganalisis data…</em>
                      <em>merumus jawapan…</em>
                      <em>menyusun poin…</em>
                    </span>
                  </div>
                  {proActive && (
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-container-high">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, (thinkSec / PRO_THINK_SECONDS) * 100)}%`,
                            background: "linear-gradient(90deg, #2dd4bf, #0ea5e9)",
                            transition: "width 1s linear",
                          }}
                        />
                      </div>
                      <span className="shrink-0 font-display text-[10px] font-bold tabular-nums text-on-surface-variant">
                        {Math.min(thinkSec, PRO_THINK_SECONDS)}s / {PRO_THINK_SECONDS}s
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
            </div>
          </div>

          <div className="no-scrollbar mx-auto flex w-full max-w-3xl shrink-0 gap-1.5 overflow-x-auto px-4 pb-2 pt-1 sm:px-6">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                data-sfx="click"
                onClick={() => void request(p)}
                disabled={busy || list.length === 0}
                className="shrink-0 rounded-full border border-outline-variant px-3.5 py-1.5 text-[11px] font-semibold text-on-surface-variant transition-all hover:border-primary/50 hover:bg-surface-container hover:text-on-surface disabled:opacity-40"
              >
                {p}
              </button>
            ))}
          </div>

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
                      void request(input.trim());
                    }
                  }}
                  placeholder="Tanya… cth. jenis terkuat Gen 5?"
                  rows={1}
                  aria-label="Soalan untuk PokeX"
                  className="max-h-40 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-6 text-on-surface outline-none placeholder:text-on-surface-variant/70"
                />
                <button
                  type="button"
                  data-sfx="click"
                  onClick={() => void request(input.trim())}
                  disabled={busy || input.trim().length === 0}
                  aria-label={tr("px.send")}
                  className="mb-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-primary text-on-primary transition-transform active:scale-90 disabled:opacity-40"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="M12 19V5m0 0-6 6m6-6 6 6" />
                  </svg>
                </button>
              </div>
              <p className="mt-1.5 text-center text-[10px] font-medium text-on-surface-variant/70">
                PokeX boleh membuat kesilapan — semak semula maklumat penting.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
