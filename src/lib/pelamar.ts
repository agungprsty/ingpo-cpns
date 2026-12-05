// Data & kalkulasi persaingan pelamar CPNS dari rilis resmi BKN.
// Dipisahkan dari DB agar mudah dites tanpa koneksi Postgres.

export type PelamarEntry = {
  instansi: string;
  pelamar: number;
  submit: number;
};

export type PelamarSnapshot = {
  asOf: Date;
  asOfLabel: string;
  rows: PelamarEntry[];
};

export const BKN_INITIAL_AS_OF = new Date("2026-12-04T11:00:00+07:00");
export const BKN_INITIAL_LABEL = "4 Des 2026 pukul 11.00 WIB";

/** Data awal resmi BKN per 4 Des 2026 pukul 11.00 WIB (22 instansi, 570.546 pelamar, 191.426 submit). */
export const BKN_INITIAL_ROWS: readonly PelamarEntry[] = [
  { instansi: "Kementerian Kehutanan", pelamar: 97788, submit: 36262 },
  { instansi: "Kementerian Hukum", pelamar: 67288, submit: 28817 },
  { instansi: "Kementerian Hak Asasi Manusia", pelamar: 51403, submit: 21761 },
  { instansi: "Kementerian Imigrasi dan Pemasyarakatan", pelamar: 62059, submit: 20454 },
  { instansi: "Badan Pengawasan Keuangan dan Pembangunan", pelamar: 29724, submit: 11784 },
  { instansi: "Kementerian Koperasi", pelamar: 27315, submit: 11208 },
  { instansi: "Kementerian Pertanian", pelamar: 26942, submit: 9456 },
  { instansi: "Badan Pusat Statistik", pelamar: 28378, submit: 9191 },
  { instansi: "Badan Pemeriksa Keuangan", pelamar: 25861, submit: 7770 },
  { instansi: "Kementerian Kelautan dan Perikanan", pelamar: 16415, submit: 6169 },
  { instansi: "Badan Gizi Nasional", pelamar: 21353, submit: 5639 },
  { instansi: "Kementerian Keuangan", pelamar: 11426, submit: 4093 },
  { instansi: "Mahkamah Agung RI", pelamar: 29982, submit: 4013 },
  { instansi: "Kementerian Kesehatan", pelamar: 12074, submit: 3577 },
  { instansi: "Kementerian Pendidikan Dasar dan Menengah", pelamar: 18442, submit: 3242 },
  { instansi: "Kementerian Agama", pelamar: 8395, submit: 3049 },
  { instansi: "Kepolisian Negara", pelamar: 8329, submit: 1698 },
  { instansi: "Badan Siber dan Sandi Negara", pelamar: 16337, submit: 1426 },
  {
    instansi: "Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional",
    pelamar: 4641,
    submit: 1024,
  },
  { instansi: "Kejaksaan Republik Indonesia", pelamar: 2811, submit: 345 },
  { instansi: "Kementerian Luar Negeri", pelamar: 1620, submit: 294 },
  { instansi: "Badan Intelijen Negara", pelamar: 1963, submit: 154 },
];

const normKey = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

/** Alias singkat yang kadang dipakai BKN di infografis vs nama penuh SSCASN. */
const INSTANSI_ALIASES: Record<string, string> = {
  "kementerian kependudukan dan pembangunan keluarga/bkkbn":
    "Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional",
  bkkbn:
    "Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional",
  "kepolisian negara republik indonesia": "Kepolisian Negara",
  "mahkamah agung": "Mahkamah Agung RI",
};

export function canonicalInstansiName(raw: string, knownNames: Iterable<string> = []): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  const key = cleaned.toLowerCase();
  const aliased = INSTANSI_ALIASES[key] ?? cleaned;
  const target = aliased.toLowerCase();
  for (const name of knownNames) {
    if (normKey(name) === target) return name;
  }
  return aliased;
}

export type KetatLevel = {
  key: "sangat-ketat" | "ketat" | "sedang" | "longgar";
  label: "Sangat ketat" | "Ketat" | "Sedang" | "Longgar";
};

export function ketatLevel(ratio: number): KetatLevel {
  if (ratio >= 25) return { key: "sangat-ketat", label: "Sangat ketat" };
  if (ratio >= 10) return { key: "ketat", label: "Ketat" };
  if (ratio >= 4) return { key: "sedang", label: "Sedang" };
  return { key: "longgar", label: "Longgar" };
}

export function formatRatio(ratio: number): string {
  const digits = ratio < 1 ? 2 : 1;
  return `${new Intl.NumberFormat("id-ID", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(ratio)}x`;
}

export function formatPct1(part: number, total: number): string {
  if (!total) return "0%";
  const v = (part / total) * 100;
  return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(v)}%`;
}

export function ratioHumanText(ratio: number): string {
  if (ratio < 1) return "Belum sampai 1 orang per 1 kursi";
  if (ratio < 1.5) return "1 sampai 2 orang berebut 1 kursi";
  return `Sekitar ${Math.round(ratio)} orang berebut 1 kursi`;
}

export function crowdCounts(ratio: number, maxIcons: number) {
  if (ratio < 1) return { totalPeople: 1, rivalsShown: 0, hasPartial: false, overflow: 0 };
  if (ratio < 1.5) return { totalPeople: 2, rivalsShown: 0, hasPartial: true, overflow: 0 };
  const totalPeople = Math.round(ratio);
  const rivalsTotal = Math.max(0, totalPeople - 1);
  const maxRivals = Math.max(0, maxIcons - 1);
  const rivalsShown = Math.min(rivalsTotal, maxRivals);
  return { totalPeople, rivalsShown, hasPartial: false, overflow: Math.max(0, rivalsTotal - rivalsShown) };
}

export const INSTANSI_SORTS = ["kursi", "ketat", "sedang", "longgar", "pelamar", "submit"] as const;
export type InstansiSort = (typeof INSTANSI_SORTS)[number];

export function parseInstansiSort(v: string | undefined): InstansiSort {
  return (INSTANSI_SORTS as readonly string[]).includes(v ?? "") ? (v as InstansiSort) : "kursi";
}

export type BaseInstansi = {
  nama: string;
  slug: string;
  formasi: number;
  kursi: number;
  gmin: number | null;
  gmax: number | null;
  baru: boolean;
  rank: number;
};

export type InstansiCompetition = BaseInstansi & {
  pelamar: number | null;
  submit: number | null;
  submitPct: number | null;
  ratio: number | null;
  submitRatio: number | null;
  level: KetatLevel | null;
};

export type CompetitionTotals = {
  kursi: number;
  pelamar: number;
  submit: number;
  submitPct: number;
  ratio: number;
  submitRatio: number;
  matchedInstansi: number;
};

export function mergeInstansiWithPelamar(list: BaseInstansi[], pelamarRows: readonly PelamarEntry[]) {
  const known = list.map((x) => x.nama);
  const byName = new Map<string, PelamarEntry>();
  for (const r of pelamarRows) {
    byName.set(normKey(canonicalInstansiName(r.instansi, known)), r);
  }
  const items: InstansiCompetition[] = list.map((item) => {
    const p = byName.get(normKey(item.nama));
    if (!p || item.kursi <= 0) {
      return { ...item, pelamar: p?.pelamar ?? null, submit: p?.submit ?? null, submitPct: null, ratio: null, submitRatio: null, level: null };
    }
    const ratio = p.pelamar / item.kursi;
    const submitRatio = p.submit / item.kursi;
    const submitPct = p.pelamar > 0 ? (p.submit / p.pelamar) * 100 : 0;
    return { ...item, pelamar: p.pelamar, submit: p.submit, submitPct, ratio, submitRatio, level: ketatLevel(ratio) };
  });

  const kursi = list.reduce((acc, x) => acc + x.kursi, 0);
  const pelamar = pelamarRows.reduce((acc, x) => acc + x.pelamar, 0);
  const submit = pelamarRows.reduce((acc, x) => acc + x.submit, 0);
  const totals: CompetitionTotals = {
    kursi,
    pelamar,
    submit,
    submitPct: pelamar > 0 ? (submit / pelamar) * 100 : 0,
    ratio: kursi > 0 ? pelamar / kursi : 0,
    submitRatio: kursi > 0 ? submit / kursi : 0,
    matchedInstansi: items.filter((x) => x.pelamar !== null).length,
  };
  return { items, totals };
}

export function filterSortInstansi(items: InstansiCompetition[], sort: InstansiSort, query?: string): InstansiCompetition[] {
  const q = query?.trim().toLowerCase() ?? "";
  let filtered = q ? items.filter((i) => i.nama.toLowerCase().includes(q)) : [...items];
  if (sort === "sedang") filtered = filtered.filter((i) => i.level?.key === "sedang");
  const byNumDesc = (a: number | null, b: number | null) => {
    if (a == null && b == null) return 0;
    if (a == null) return 1;
    if (b == null) return -1;
    return b - a;
  };
  const byNumAsc = (a: number | null, b: number | null) => {
    if (a == null && b == null) return 0;
    if (a == null) return 1;
    if (b == null) return -1;
    return a - b;
  };
  filtered.sort((a, b) => {
    if (sort === "ketat" || sort === "sedang") return byNumDesc(a.ratio, b.ratio) || b.kursi - a.kursi;
    if (sort === "longgar") return byNumAsc(a.ratio, b.ratio) || b.kursi - a.kursi;
    if (sort === "pelamar") return byNumDesc(a.pelamar, b.pelamar) || b.kursi - a.kursi;
    if (sort === "submit") return byNumDesc(a.submit, b.submit) || b.kursi - a.kursi;
    return b.kursi - a.kursi;
  });
  return filtered.map((item, idx) => ({ ...item, rank: idx + 1 }));
}

export function topPersaingan(items: InstansiCompetition[], count = 5) {
  const withRatio = items.filter((i): i is InstansiCompetition & { ratio: number; pelamar: number; submit: number; level: KetatLevel } => i.ratio !== null && i.pelamar !== null && i.submit !== null && i.level !== null);
  const ketat = [...withRatio].sort((a, b) => b.ratio - a.ratio).slice(0, count);
  const longgar = [...withRatio].sort((a, b) => a.ratio - b.ratio).slice(0, count);
  return { ketat, longgar };
}

const parseIntID = (s: string) => {
  const clean = s.replace(/[.\s,]/g, "");
  if (!/^\d+$/.test(clean)) return null;
  return Number(clean);
};

/**
 * Parse teks tabel tempelan dari rilis BKN:
 * format tiap baris: `[No] <Instansi> <Pelamar> <Submit>` dipisah tab, pipa `|`, atau dua spasi+.
 */
export function parsePelamarPaste(
  rawText: string,
  knownNames: readonly string[],
): { ok: true; rows: PelamarEntry[]; unmatched: string[] } | { ok: false; error: string } {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { ok: false, error: "Daftar pelamar tidak boleh kosong." };

  const knownSet = new Set(knownNames.map(normKey));
  const byInstansi = new Map<string, PelamarEntry>();
  const unmatched: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Lewati baris header jika ikut tertempel.
    if (/^(no\.?\s+)?instansi\b/i.test(line)) continue;
    let parts = line.includes("\t")
      ? line.split("\t").map((x) => x.trim()).filter(Boolean)
      : line.includes("|")
        ? line.split("|").map((x) => x.trim()).filter(Boolean)
        : line.split(/\s{2,}/).map((x) => x.trim()).filter(Boolean);

    // Fallback: pisahkan 2 angka terakhir bila hanya dipisah 1 spasi.
    if (parts.length < 3) {
      const m = line.match(/^(?:\d+\.?\s+)?(.+?)\s+([\d.,]+)\s+([\d.,]+)$/);
      if (m) parts = [m[1].trim(), m[2], m[3]];
    }
    if (parts.length >= 4 && /^\d+\.?$/.test(parts[0])) parts = parts.slice(1);
    if (parts.length !== 3) {
      return { ok: false, error: `Baris ${i + 1} tidak dikenali. Gunakan format: Instansi [tab] Pelamar [tab] Submit.` };
    }
    const pelamar = parseIntID(parts[1]);
    const submit = parseIntID(parts[2]);
    if (pelamar === null || submit === null) {
      return { ok: false, error: `Baris ${i + 1}: angka pelamar atau submit tidak valid.` };
    }
    if (submit > pelamar) {
      return { ok: false, error: `Baris ${i + 1}: jumlah submit lebih besar dari pelamar.` };
    }
    const instansi = canonicalInstansiName(parts[0], knownNames);
    if (knownSet.size > 0 && !knownSet.has(normKey(instansi))) unmatched.push(instansi);
    byInstansi.set(normKey(instansi), { instansi, pelamar, submit });
  }

  const rows = [...byInstansi.values()];
  if (rows.length === 0) return { ok: false, error: "Tidak ada baris data yang terbaca." };
  return { ok: true, rows, unmatched };
}
