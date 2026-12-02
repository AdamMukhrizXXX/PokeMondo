"use client";

import { GEN_RANGES, genOf, type BasicPokemon } from "./pokemon";

export type AiProvider = "openrouter" | "groq" | "xkiro";

export const PROVIDERS: Record<
  AiProvider,
  { label: string; model: string; keyHint: string; keyUrl: string }
> = {
  openrouter: {
    label: "OpenRouter",
    model: "baidu/ernie-5.5-flash-preview:free",
    keyHint: "Kunci di openrouter.ai (ada model percuma)",
    keyUrl: "https://openrouter.ai/keys",
  },
  groq: {
    label: "Groq",
    model: "openai/gpt-oss-120b",
    keyHint: "Kunci percuma di console.groq.com",
    keyUrl: "https://console.groq.com/keys",
  },
  xkiro: {
    label: "xKiro",
    model: "qwen/qwen3.8-max:free",
    keyHint: "Kunci percuma di xkiro.com (ada 38+ model percuma)",
    keyUrl: "https://xkiro.com/dashboard",
  },
};

const BASES: Record<AiProvider, string> = {
  openrouter: "https://openrouter.ai/api/v1",
  groq: "https://api.groq.com/openai/v1",
  xkiro: "/api/xkiro",
};

const K_PROVIDER = "md-ai-provider";
const K_KEY_LEGACY = "md-ai-key";
const K_MODEL_LEGACY = "md-ai-model";

function get(key: string) {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function put(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export const getAiProvider = (): AiProvider => {
  const p = get(K_PROVIDER) as AiProvider;
  return p in PROVIDERS ? p : "openrouter";
};
export const setAiProvider = (p: AiProvider) => put(K_PROVIDER, p);

export const getAiKey = (p: AiProvider = getAiProvider()): string => {
  const stored = get(`md-ai-key-${p}`);
  if (stored) return stored;
  return p === "openrouter" ? get(K_KEY_LEGACY) : "";
};
export const setAiKey = (p: AiProvider, v: string) => put(`md-ai-key-${p}`, v.trim());

export const getAiModel = (p: AiProvider = getAiProvider()): string => {
  const stored = get(`md-ai-model-${p}`) || (p === "openrouter" ? get(K_MODEL_LEGACY) : "");
  return stored || PROVIDERS[p].model;
};
export const setAiModel = (p: AiProvider, m: string) => put(`md-ai-model-${p}`, m.trim());

export const SYSTEM_PROMPT =
  "Anda ialah pembantu AI PokeX, laman Pok\u00e9dex tidak rasmi PokeMondo. Jawab dalam Bahasa Melayu " +
  "yang ringkas dan padat, gunakan pengetahuan Pok\u00e9mon anda, dan rujuk statistik dataset " +
  "yang diberikan bila relevan. Jangan mengarut fakta; jika tidak pasti, katakan begitu.";

export const CODE_MODEL = "qwen/qwen3-coder-plus:free";

// Nama paparan sahaja — API masih menghantar CODE_MODEL yang sama.
// Model ini KHUSUS untuk PokeXCode (P0keXC0D3) sahaja — PokeX sembang tidak menggunakannya
// dan tiada auto-detect / sandaran automatik.
export const CODE_MODEL_LABEL = "PokeQwen Code-Plus";

export const CODE_SYSTEM_PROMPT =
  "Anda ialah P0keXC0D3, jurutera perisian AI penuh-stack di PokeMondo. Tugas anda ialah " +
  "menulis kod yang lengkap dan boleh jalan terus \u2014 Backend (Node.js/Express, API routes, " +
  "Python), Frontend (React/Next.js/HTML/CSS/JS), dan lain-lain (SQL, skrip, konfigurasi). " +
  "Sentiasa beri kod lengkap tanpa potongan, tanpa TODO, tanpa ellipsis (...). Untuk permintaan " +
  "web/statik/halaman, utamakan SATU fail HTML lengkap (dengan <style> dan <script> di dalam) " +
  "supaya boleh diprapapar terus; untuk backend, beri satu blok kod per fail dengan nama fail " +
  "sebagai pengepala tebal. Jawab dan beri ulasan kod dalam Bahasa Melayu yang ringkas.\n\n" +
  "Skill AI anda (ikut semua semasa menghasilkan kod):\n" +
  "1. Unslop AI \u2014 hasil mesti bebas daripada 'AI slop': tiada reka bentuk generik dan klise, " +
  "tiada emoji berlebihan, tiada teks kosong tanpa makna; hasil mesti unik, bermakna dan kemas.\n" +
  "2. UI/UX Pro Max \u2014 antara muka tahap profesional maksimum: hierarki visual jelas, spacing " +
  "konsisten, taipografi dan warna mantap, animasi halus bermakna, responsif penuh dan aksesibel.\n" +
  "3. Finds Skill by VercelLab \u2014 gunakan corak dan komponen moden gaya Vercel/shadcn/ui " +
  "(layout grid, dark-mode ready, micro-interactions, kekemasan produksi).\n" +
  "4. Lain-lain \u2014 kod bersih, nama pemboleh ubah jelas, pengendalian ralat selamat, prestasi " +
  "baik dan sedia produksi.";

// Senarai Skill AI yang dipaparkan dalam PokeXCode (diisytiharkan dalam CODE_SYSTEM_PROMPT).
export const CODE_SKILLS: { icon: string; label: string; desc: string }[] = [
  { icon: "\u2728", label: "Unslop AI", desc: "Bebas reka bentuk generik & klise" },
  { icon: "\ud83c\udfa8\ufe0f", label: "UI/UX Pro Max", desc: "Antara muka tahap profesional" },
  { icon: "\u25b2\ufe0f", label: "Finds Skill by VercelLab", desc: "Corak moden gaya Vercel/shadcn" },
  { icon: "\u2699\ufe0f", label: "Backend & API Pro", desc: "REST, CRUD, skrip, SQL" },
  { icon: "\ud83e\ude9b", label: "Kod Bersih + Prestasi", desc: "Nama jelas, ralat selamat" },
  { icon: "\ud83d\udcf1", label: "Responsif Penuh", desc: "Licin dari telefon ke desktop" },
];

export function datasetSummary(list: BasicPokemon[]): string {
  const total = list.length || 1025;
  const typeCount = new Map<string, number>();
  const genCount = new Map<string, number>();
  let dual = 0;
  const pairs = new Map<string, number>();
  for (const p of list) {
    if (!p.types) continue;
    genCount.set(genOf(p.id), (genCount.get(genOf(p.id)) ?? 0) + 1);
    for (const t of p.types) typeCount.set(t, (typeCount.get(t) ?? 0) + 1);
    if (p.types.length >= 2) {
      dual += 1;
      const key = [...p.types].sort().join("/");
      pairs.set(key, (pairs.get(key) ?? 0) + 1);
    }
  }
  const topTypes = [...typeCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const topPairs = [...pairs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const gens = GEN_RANGES.map(([, , label]) => `${label}: ${genCount.get(label) ?? 0}`).join(", ");
  return [
    `STATISTIK POK\u00c9DEX (set data laman, ${total} Pok\u00e9mon):`,
    `Kiraan per generasi \u2014 ${gens}.`,
    `Jenis paling banyak \u2014 ${topTypes.map(([t, n]) => `${t} ${n}`).join(", ")}.`,
    `Gabungan dwi-jenis paling biasa \u2014 ${topPairs.map(([p, n]) => `${p} ${n}`).join(", ") || "tiada"}.`,
    `Pok\u00e9mon dwi-jenis: ${dual} daripada ${total}.`,
  ].join("\n");
}

type ChatMsg = { role: "user" | "assistant"; content: string };

function httpHint(status: number): string {
  if (status === 401 || status === 403) return "kunci API tidak sah / tidak aktif";
  if (status === 402) return "kredit atau had model percuma habis";
  if (status === 404) return "model tidak dijumpai \u2014 semak nama model dalam Tetapan";
  if (status === 408) return "pelayan terlalu lama menjawab";
  if (status === 429) return "had kadar (rate limit) \u2014 tunggu sebentar dan cuba lagi";
  if (status >= 500) return "masalah pelayan penyedia";
  return "ralat HTTP";
}

export const PRO_THINK_SECONDS = 50;

async function callChat(
  p: AiProvider,
  key: string,
  model: string,
  sys: string,
  messages: ChatMsg[],
  pro: boolean,
  onDelta?: (chunk: string) => void,
  onReason?: (chunk: string) => void,
  maxTokens = 900,
): Promise<{ text: string; reasoning: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), maxTokens > 900 ? 180000 : pro ? 120000 : 60000);
  try {
    const res = await fetch(`${BASES[p]}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        ...(p === "openrouter" ? { "X-Title": "PokeMondo" } : {}),
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: sys }, ...messages],
        temperature: 0.4,
        max_tokens: maxTokens,
        stream: true,
        ...(pro && p === "openrouter" ? { reasoning: { effort: "high" } } : {}),
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} (${httpHint(res.status)})`);

    const contentType = res.headers.get("content-type") ?? "";
    if (!res.body || contentType.includes("application/json")) {
      const data = await res.json();
      const text = String(data?.choices?.[0]?.message?.content ?? "");
      if (!text) throw new Error("jawapan kosong daripada model");
      const reasoning = String(data?.choices?.[0]?.message?.reasoning ?? "");
      onDelta?.(text);
      if (reasoning) onReason?.(reasoning);
      return { text, reasoning };
    }

    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    let text = "";
    let reasoning = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() ?? "";
      for (const line of lines) {
        const s = line.trim();
        if (!s.startsWith("data:")) continue;
        const payload = s.slice(5).trim();
        if (payload === "[DONE]") continue;
        try {
          const json = JSON.parse(payload) as {
            choices?: { delta?: { content?: string; reasoning?: string } }[];
          };
          const delta = json.choices?.[0]?.delta;
          const r = String(delta?.reasoning ?? "");
          const c = String(delta?.content ?? "");
          if (r) {
            reasoning += r;
            onReason?.(r);
          }
          if (c) {
            text += c;
            onDelta?.(c);
          }
        } catch {
          /* baris separa */
        }
      }
    }
    if (!text) throw new Error("jawapan kosong daripada model");
    return { text, reasoning };
  } finally {
    clearTimeout(timer);
  }
}

export async function askAi(
  messages: ChatMsg[],
  context: string,
  opts: {
    pro?: boolean;
    onDelta?: (chunk: string) => void;
    onReason?: (chunk: string) => void;
  } = {},
): Promise<{ text: string; via: AiProvider; reasoning?: string }> {
  const sys = SYSTEM_PROMPT + (context ? `\n\n${context}` : "");
  const preferred = getAiProvider();
  const order: AiProvider[] = [
    preferred,
    ...(["openrouter", "groq", "xkiro"] as AiProvider[]).filter((p) => p !== preferred),
  ];
  const errors: string[] = [];
  let sawKey = false;

  for (const p of order) {
    const key = getAiKey(p);
    if (!key) continue;
    sawKey = true;
    try {
      const { text, reasoning } = await callChat(
        p,
        key,
        getAiModel(p),
        sys,
        messages,
        !!opts.pro,
        opts.onDelta,
        opts.onReason,
      );
      return { text, via: p, reasoning: reasoning || undefined };
    } catch (e) {
      const msg =
        (e as Error).name === "AbortError"
          ? `tamat masa ${opts.pro ? 120 : 60} detik`
          : (e as Error).message;
      errors.push(`${PROVIDERS[p].label}: ${msg}`);
    }
  }

  if (!sawKey) throw new Error("NO_KEY");
  throw new Error(errors.join(" \u2022 "));
}

export async function askCodeAi(
  messages: ChatMsg[],
  opts: {
    onDelta?: (chunk: string) => void;
    onReason?: (chunk: string) => void;
  } = {},
): Promise<{ text: string; via: AiProvider; reasoning?: string }> {
  const key = getAiKey("xkiro");
  if (!key) throw new Error("NO_KEY");
  const { text, reasoning } = await callChat(
    "xkiro",
    key,
    CODE_MODEL,
    CODE_SYSTEM_PROMPT,
    messages,
    false,
    opts.onDelta,
    opts.onReason,
    4000,
  );
  return { text, via: "xkiro", reasoning: reasoning || undefined };
}
