"use client";

import pkg from "../../package.json";
import { FadeIn } from "./Reveal";
import { useT } from "../lib/i18n";

type Entry = {
  version: string;
  title: string;
  note: string;
  current?: boolean;
  items: string[];
};

const ENTRIES: Entry[] = [
  {
    version: "v1.2.6",
    title: "Sokongan Penuh Semua Peranti — Telefon, Tablet & Lainnya",
    note: "Kemas kini terkini",
    current: true,
    items: [
      "UI kini menyokong semua peranti — telefon, tablet, komputer riba dan peranti lain; kandungan PokeX & PokeXCode tidak lagi terhimpit menjadi lempeng apabila menggunakan telefon",
      "Susun atur responsif penuh halaman PokeX & PokeXCode — kepala halaman, cip, butang Analisis, kad Pro Thinking, bar cadangan, kotak mesej, komposer dan kad Tetapan menyesuaikan saiz & jarak secara automatik mengikut skrin (kecil hingga besar)",
      "P0keXC0D3 turut responsif — pengepala, butang Preview Web, kotak kod hitam, panel Auto-detect Preview Web dan pop up prapapar dibaiki untuk skrin kecil supaya tulisan sentiasa jelas dan boleh dibaca",
      "Kawasan sembang kini mempunyai ketinggian minimum yang berbeza mengikut peranti (144px pada telefon, 192px pada skrin besar) supaya mesej sentiasa mempunyai ruang yang cukup",
      "Halaman Utama (Home) kini Parallax Scrolling — hero, Pikachu, bar marquee, tajuk generasi dan kad Terokai bergerak pada kelajuan berbeza berlapis untuk rasa kedalaman 3D, dengan 5 sprite Pokémon hanyut berlapis di latar belakang; menghormati prefers-reduced-motion dan kekal lancar (transform + rAF sahaja)",
      "Changelog dibersihkan — hanya v1.2.6 (terkini) dan v1.2.5 dipaparkan",
    ],
  },
  {
    version: "v1.2.5",
    title: "Download Resource Muzik — Muzik Perlu Dimuat Turun Dahulu",
    note: "Kemas kini terdahulu",
    items: [
      "Halaman baharu Download Resource Muzik (Online) di /muzik-sumber — semua 201 lagu OST boleh dimuat turun satu persatu (satu muat turun aktif pada satu masa, bar kemajuan %/saiz masa-nyata) dan disimpan kekal dalam pelayar (IndexedDB)",
      "Semua muzik OST kini menjadi Download Resource — lagu hanya boleh diputar selepas sumbernya dimuat turun; kalau tiada resource download, tiada muzik yang keluar atau diputar (pemain kekal senyap dan memaparkan peringatan)",
      "Pustaka Muzik menunjukkan status setiap lagu OST: Sedia (boleh main terus) atau butang Muat Turun yang memaut ke halaman sumber; lagu import anda tetap boleh dimain seperti biasa",
      "Menu samping baharu “Sumber Muzik” (diterjemah 20 bahasa)",
      "ChatAI baharu P0keXC0D3 dalam halaman PokeX (tab khas) — jurutera kod penuh-stack untuk menulis kod Backend, Frontend dan lain-lain melalui API xKiro, model PokeQwen Code-Plus (qwen/qwen3-coder-plus:free — khusus untuk PokeXCode sahaja, tidak boleh digunakan oleh PokeX dan tiada auto-detect)",
      "Ikon PokeQwen Code-Plus lebih berwarna dan hidup — Pokeball berayun + ikon kod berdenyut, halo pelangi berputar dan kilauan berkelip (Live Motion), dengan sokongan kurangkan-gerakan",
      "Skill AI baharu dalam PokeXCode — cip berwarna berkilau (Unslop AI, UI/UX Pro Max, Finds Skill by VercelLab, Backend & API Pro, Kod Bersih + Prestasi, Responsif Penuh) yang diikuti benar oleh model semasa menghasilkan kod",
      "Butang Preview Web dalam P0keXC0D3 — prapapar kod web terus dalam pop up sand-boxed (iframe selamat) atau buka dalam tab baharu, dengan prapapar ikut mesej",
      "Halaman baharu Ulasan & Rating di /ulasan — pengunjung boleh memberi ulasan & rating bintang secara masa nyata (bersegerak setiap 4 saat) dan dilihat oleh semua orang termasuk pemilik, dengan ringkasan purata & agihan bintang yang dikira langsung",
      "UI PokeX & PokeXCode dikembalikan kepada gaya asal yang besar dan penuh skrin (kad berkedepalan dengan bayang, skrol di dalam kad sahaja) mengikut maklum balas pengguna selepas percubaan gaya chat moden",
      "Blok kod dalam P0keXC0D3 kini dipaparkan dalam kotak hitam gaya editor (pengepala bahasa, butang Salin, skrol) dan Preview Web dikesan secara automatik secara semulajadi — panel pratonton langsung muncul sendiri dengan bingkai gradien beranimasi selepas jawapan selesai",
      "Pembaikan teliti ikon PokeX yang kadang-kadang hilang — punca: id gradien SVG pendua apabila ikon dirender beberapa kali serentak; setiap ikon kini mempunyai id unik (useId) supaya sentiasa dilukis dengan betul",
      "Pembaikan bug UI PokeX & PokeXCode — kandungan tidak lagi terhimpit sehingga tulisan sukar dibaca; semua teks, butang dan kad dipaparkan penuh dengan jelas dalam susun atur asal",
    ],
  },
];

export default function ChangelogSection() {
  const t = useT();
  return (
    <section
      id="changelog"
      className="px-5 pb-8 pt-4 sm:px-8 lg:px-16"
      aria-label="Changelog PokeMondo"
    >
      <div className="mx-auto max-w-4xl">
        <div className="anim-rise">
          <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-primary">
            Changelog
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              {t("cl.title")}
            </h2>
            <span className="rounded-full bg-primary px-3 py-1 font-display text-[11px] font-bold text-on-primary shadow-e1">
              {t("cl.current").replace("{v}", pkg.version)}
            </span>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-on-surface-variant">
            {t("cl.sub")}
          </p>
        </div>

        <ol className="mt-8 flex flex-col gap-5">
          {ENTRIES.map((entry, ei) => (
            <li key={entry.version}>
              <FadeIn delay={ei * 0.06}>
                <article className="relative rounded-[1.5rem] border border-outline-variant bg-surface-container-low p-6 sm:p-7">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`rounded-full px-3.5 py-1 font-display text-xs font-extrabold ${
                        entry.current
                          ? "bg-primary text-on-primary shadow-e1"
                          : "bg-secondary-container text-on-secondary-container"
                      }`}
                    >
                      {entry.version}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                        entry.current
                          ? "bg-tertiary-container text-on-tertiary-container"
                          : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {entry.current ? t("cl.now") : entry.version === "v1.0.0" ? t("cl.first") : t("cl.prev")}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-extrabold text-on-surface">
                    {entry.title}
                  </h3>
                  <ul className="mt-3 flex flex-col gap-2">
                    {entry.items.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-on-surface-variant">
                        <i
                          aria-hidden
                          className="mt-[7px] size-1.5 shrink-0 rounded-full"
                          style={{
                            background: entry.current
                              ? "linear-gradient(135deg, #2dd4bf, #0ea5e9)"
                              : "var(--md-outline)",
                          }}
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </article>
              </FadeIn>
            </li>
          ))}
        </ol>

        <p className="mt-6 text-center text-xs text-on-surface-variant">
          PokeMondo dibangunkan secara berterusan — versi seterusnya akan direkodkan di halaman ini.
        </p>
      </div>
    </section>
  );
}
