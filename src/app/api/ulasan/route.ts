export const dynamic = "force-dynamic";

// Simpanan ulasan awam (semua pengunjung melihat ulasan yang sama, masa nyata).
// Nilai yang disimpan: { reviews: [{ id, n (nama), r (rating 1-5), t (teks), ts }] }
const ULASAN_STORE_ID = "ff808181a2289a8e01a23711d04755d4";
const STORE_URL = `https://api.restful-api.dev/objects/${ULASAN_STORE_ID}`;

export type Review = { id: string; n: string; r: number; t: string; ts: number };

const MAX_REVIEWS = 200;

function cleanText(v: unknown, max: number): string {
  return String(v ?? "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .trim()
    .slice(0, max);
}

function parseReviews(raw: unknown): Review[] {
  const data = (raw as { data?: { reviews?: unknown } })?.data;
  const list = (data as { reviews?: unknown })?.reviews;
  if (!Array.isArray(list)) return [];
  return list
    .filter((x): x is Review => !!x && typeof x === "object")
    .slice(0, MAX_REVIEWS)
    .map((x) => ({
      id: cleanText(x.id, 40) || Math.random().toString(36).slice(2, 10),
      n: cleanText(x.n, 40) || "Tanpa Nama",
      r: Math.min(5, Math.max(1, Math.round(Number(x.r) || 0))) || 5,
      t: cleanText(x.t, 500),
      ts: Number(x.ts) || Date.now(),
    }));
}

async function readStore(): Promise<Review[]> {
  try {
    const res = await fetch(`${STORE_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return [];
    return parseReviews(await res.json());
  } catch {
    return [];
  }
}

async function writeStore(reviews: Review[]): Promise<boolean> {
  try {
    const res = await fetch(STORE_URL, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "pokemondo-ulasan", data: { reviews: reviews.slice(0, MAX_REVIEWS) } }),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function GET() {
  const reviews = await readStore();
  reviews.sort((a, b) => b.ts - a.ts);
  return Response.json({ reviews }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  let body: { n?: unknown; r?: unknown; t?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Permintaan tidak sah" }, { status: 400 });
  }

  const n = cleanText(body.n, 40) || "Tanpa Nama";
  const rNum = Math.round(Number(body.r));
  if (!(rNum >= 1 && rNum <= 5)) {
    return Response.json({ error: "Rating mesti 1 hingga 5 bintang" }, { status: 400 });
  }
  const t = cleanText(body.t, 500);
  if (t.length < 3) {
    return Response.json({ error: "Ulasan terlalu pendek (minimum 3 aksara)" }, { status: 400 });
  }

  const reviews = await readStore();
  reviews.unshift({
    id: `rv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    n,
    r: rNum,
    t,
    ts: Date.now(),
  });
  const next = reviews.slice(0, MAX_REVIEWS);
  const ok = await writeStore(next);
  if (!ok) {
    return Response.json({ error: "Gagal menyimpan ulasan — cuba lagi sebentar" }, { status: 503 });
  }
  next.sort((a, b) => b.ts - a.ts);
  return Response.json({ ok: true, reviews: next }, { headers: { "Cache-Control": "no-store" } });
}
