// Mesin rekomendasi & perbandingan objektif "Bantu Pilih" CPNS 2026.
// Fungsi murni tanpa koneksi DB agar mudah diuji dan bebas halusinasi.

import { formatGaji, formatNumber } from "./format.ts";
import { formatPct1, formatRatio, type InstansiCompetition } from "./pelamar.ts";

export type Prioritas = "seimbang" | "longgar" | "gaji" | "kursi";
export type SkbPref = "bebas" | "cat";

export type AdvisorInput = {
  pendidikan: string;
  umur?: number;
  jenis?: string;
  penempatan?: string;
  prioritas: Prioritas;
  skb: SkbPref;
  punyaStr: boolean;
  hindariSatuKursi: boolean;
};

export const PENEMPATAN_PRESETS = [
  "Pusat / Jakarta",
  "Jawa",
  "Sumatera",
  "Kalimantan",
  "Sulawesi",
  "Bali & Nusa Tenggara",
  "Maluku & Papua",
] as const;

const REGION_KEYWORDS: Record<string, string[]> = {
  "pusat / jakarta": ["jakarta", "unit pusat", "unit utama", "sekretariat jenderal", "inspektorat jenderal", "pusat"],
  jakarta: ["jakarta", "unit pusat", "unit utama", "pusat"],
  jawa: ["jawa", "jakarta", "banten", "bandung", "bogor", "bekasi", "depok", "semarang", "solo", "surakarta", "yogyakarta", "jogja", "surabaya", "malang", "cirebon", "gunung gede", "gunung halimun", "bromo", "merapi", "alas purwo", "baluran", "ujung kulon"],
  sumatera: ["sumatera", "sumatra", "aceh", "medan", "padang", "pekanbaru", "riau", "jambi", "palembang", "bengkulu", "lampung", "bangka", "belitung", "batam", "way kambas", "bukit barisan", "kerinci seblat", "gunung leuser", "berbak", "sembilang", "tesso nilo"],
  kalimantan: ["kalimantan", "pontianak", "palangka", "banjarmasin", "banjarbaru", "samarinda", "balikpapan", "tarakan", "nusantara", "tanjung puting", "kutai", "betung kerihun", "kayan mentarang", "sebangau"],
  sulawesi: ["sulawesi", "makassar", "manado", "palu", "kendari", "gorontalo", "mamuju", "bunaken", "lore lindu", "wakatobi", "bantimurung", "bogani nani"],
  "bali & nusa tenggara": ["bali", "denpasar", "nusa tenggara", "ntb", "ntt", "mataram", "lombok", "kupang", "komodo", "rinjani", "kelimutu", "bali barat"],
  "maluku & papua": ["maluku", "ambon", "ternate", "papua", "jayapura", "sorong", "manokwari", "merauke", "timika", "wasur", "lorentz", "teluk cenderawasih", "manusela", "aketajawe"],
};

// Alias nama provinsi/kota ke nama balai/taman nasional atau singkatan resmi di SSCASN
const LOCAL_ALIASES: Record<string, string[]> = {
  lampung: ["lampung", "bandar lampung", "way kambas", "bukit barisan selatan"],
  "bandar lampung": ["bandar lampung", "lampung", "way kambas", "bukit barisan selatan"],
  "jawa barat": ["jawa barat", "bandung", "bogor", "bekasi", "depok", "cirebon", "gunung gede", "gunung halimun", "ciremai"],
  jabar: ["jawa barat", "bandung", "bogor", "bekasi", "depok", "cirebon"],
  "jawa tengah": ["jawa tengah", "semarang", "surakarta", "solo", "purwokerto", "karimunjawa", "merbabu"],
  jateng: ["jawa tengah", "semarang", "surakarta", "solo"],
  "jawa timur": ["jawa timur", "surabaya", "malang", "jember", "bromo", "alas purwo", "baluran", "meru betiri"],
  jatim: ["jawa timur", "surabaya", "malang", "bromo", "baluran"],
  yogyakarta: ["yogyakarta", "jogja", "sleman", "bantul", "merapi"],
  jogja: ["yogyakarta", "jogja", "merapi"],
  banten: ["banten", "serang", "tangerang", "ujung kulon"],
  "dki jakarta": ["jakarta", "unit pusat", "unit utama"],
  "sumatera utara": ["sumatera utara", "medan", "gunung leuser", "batang gadis"],
  sumut: ["sumatera utara", "medan"],
  "sumatera barat": ["sumatera barat", "padang", "siberut"],
  sumbar: ["sumatera barat", "padang"],
  "sumatera selatan": ["sumatera selatan", "palembang", "sembilang"],
  sumsel: ["sumatera selatan", "palembang"],
  riau: ["riau", "pekanbaru", "tesso nilo"],
  kepri: ["kepulauan riau", "batam", "tanjungpinang"],
  jambi: ["jambi", "kerinci seblat", "berbak"],
  bengkulu: ["bengkulu", "kerinci seblat", "bukit barisan selatan"],
  aceh: ["aceh", "banda aceh", "gunung leuser"],
  "kalimantan barat": ["kalimantan barat", "pontianak", "betung kerihun", "danau sentarum"],
  "kalimantan tengah": ["kalimantan tengah", "palangka", "tanjung puting", "sebangau"],
  "kalimantan selatan": ["kalimantan selatan", "banjarmasin", "banjarbaru"],
  "kalimantan timur": ["kalimantan timur", "samarinda", "balikpapan", "kutai", "nusantara"],
  "kalimantan utara": ["kalimantan utara", "tarakan", "kayan mentarang"],
  "sulawesi selatan": ["sulawesi selatan", "makassar", "bantimurung"],
  "sulawesi utara": ["sulawesi utara", "manado", "bunaken"],
  "sulawesi tengah": ["sulawesi tengah", "palu", "lore lindu"],
  "sulawesi tenggara": ["sulawesi tenggara", "kendari", "wakatobi"],
  ntb: ["nusa tenggara barat", "mataram", "lombok", "rinjani", "tambora"],
  ntt: ["nusa tenggara timur", "kupang", "komodo", "kelimutu"],
};

const PARENT_REGION_MAP: [string, string[]][] = [
  ["Sumatera", ["sumatera", "sumatra", "sumut", "sumbar", "sumsel", "aceh", "medan", "padang", "pekanbaru", "riau", "kepri", "batam", "jambi", "palembang", "bengkulu", "lampung", "bangka", "belitung"]],
  ["Jawa", ["jawa", "jabar", "jateng", "jatim", "jakarta", "dki", "banten", "tangerang", "serang", "bandung", "bogor", "bekasi", "depok", "cirebon", "semarang", "solo", "surakarta", "yogyakarta", "jogja", "surabaya", "malang", "jember"]],
  ["Kalimantan", ["kalimantan", "kalbar", "kalteng", "kalsel", "kaltim", "kaltara", "pontianak", "palangka", "banjarmasin", "banjarbaru", "samarinda", "balikpapan", "tarakan", "nusantara"]],
  ["Sulawesi", ["sulawesi", "sulsel", "sulut", "sulteng", "sultra", "sulbar", "makassar", "manado", "palu", "kendari", "gorontalo", "mamuju"]],
  ["Bali & Nusa Tenggara", ["bali", "denpasar", "nusa tenggara", "ntb", "ntt", "mataram", "lombok", "kupang"]],
  ["Maluku & Papua", ["maluku", "ambon", "ternate", "papua", "jayapura", "sorong", "manokwari", "merauke", "timika"]],
];

export function parentRegionOf(raw: string | undefined): string | null {
  const clean = raw?.trim().toLowerCase() ?? "";
  if (!clean || REGION_KEYWORDS[clean]) return null;
  for (const [label, hints] of PARENT_REGION_MAP) {
    if (hints.some((h) => clean.includes(h))) return label;
  }
  return null;
}

export function expandLokasiTiers(raw: string | undefined): { exact: string[]; regional: string[]; parentLabel: string | null } {
  const clean = raw?.trim().toLowerCase() ?? "";
  if (!clean) return { exact: [], regional: [], parentLabel: null };
  if (REGION_KEYWORDS[clean]) return { exact: REGION_KEYWORDS[clean], regional: [], parentLabel: null };
  const exact = LOCAL_ALIASES[clean] ?? [clean];
  const parentLabel = parentRegionOf(clean);
  const regional = parentLabel ? (REGION_KEYWORDS[parentLabel.toLowerCase()] ?? []) : [];
  return { exact, regional, parentLabel };
}

export function expandLokasiKeywords(raw: string | undefined): string[] {
  return expandLokasiTiers(raw).exact;
}

export function matchesKeywords(lokasiFormasi: string, keys: string[]): boolean {
  if (keys.length === 0) return true;
  const hay = lokasiFormasi.toLowerCase();
  return keys.some((k) => hay.includes(k));
}

export function matchesLokasi(lokasiFormasi: string, penempatan: string | undefined): boolean {
  return matchesKeywords(lokasiFormasi, expandLokasiKeywords(penempatan));
}

export type AdvisorCandidate = {
  id: string;
  namaJabatan: string;
  instansi: string;
  lokasiFormasi: string;
  jenisFormasi: string;
  jumlah: number;
  usiaMin: number | null;
  usiaMax: number | null;
  penghasilanMin: number | null;
  penghasilanMax: number | null;
  isButuhStr: boolean | null;
};

export type SkbProfile = {
  fullCat: boolean;
  label: string;
  detail: string;
};

const SKB_FULL_CAT = new Set([
  "Kementerian Koperasi",
  "Badan Gizi Nasional",
  "Badan Pengawasan Keuangan dan Pembangunan",
  "Kementerian Kesehatan",
  "Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional",
  "Badan Pusat Statistik",
  "Kementerian Pendidikan Dasar dan Menengah",
  "Kementerian Pertanian",
  "Kementerian Agama",
]);

const SKB_NON_CAT_NOTES: Record<string, string> = {
  "Kejaksaan Republik Indonesia": "Ada tes kesehatan fisik, jiwa, psikotes, dan wawancara selain CAT.",
  "Kementerian Hukum": "Ada kesamaptaan atau pengamatan fisik, psikotes, dan wawancara selain CAT.",
  "Kementerian Hak Asasi Manusia": "Ada psikotes, pemeriksaan kesehatan atau fisik, dan wawancara selain CAT.",
  "Kementerian Imigrasi dan Pemasyarakatan": "Jabatan operasional seperti penjaga tahanan memiliki tes kesamaptaan dan wawancara.",
  "Kementerian Kehutanan": "Jabatan lapangan seperti Polisi Kehutanan memiliki tes kesamaptaan fisik dan kesehatan.",
  "Kepolisian Negara": "Ada psikotes, kesehatan, kesamaptaan jasmani, dan mental kepribadian.",
  "Badan Siber dan Sandi Negara": "Ada psikotes, pemeriksaan kesehatan, dan uji teknis keamanan siber.",
  "Mahkamah Agung RI": "Jabatan tertentu mencakup psikotes dan wawancara selain CAT.",
  "Badan Pemeriksa Keuangan": "Jabatan pemeriksa tertentu mencakup psikotes dan wawancara.",
  "Kementerian Kelautan dan Perikanan": "Jabatan pengawas atau awak kapal memiliki uji praktik dan kesehatan pelayaran.",
  "Kementerian Keuangan": "Terdapat psikotes dan tes kesehatan atau kebugaran sesuai ketentuan SK.",
  "Badan Intelijen Negara": "Ada seleksi kesehatan, psikologi, kesamaptaan, dan mental ideologi.",
  "Kementerian Luar Negeri": "Ada tes substansi kebahasaan, psikotes, dan wawancara diplomatik.",
};

export function getSkbProfile(instansi: string): SkbProfile {
  if (SKB_FULL_CAT.has(instansi)) {
    return {
      fullCat: true,
      label: "SKB Full CAT BKN",
      detail: "Penilaian SKB murni berbasis komputer CAT BKN tanpa tes fisik atau wawancara tambahan.",
    };
  }
  return {
    fullCat: false,
    label: "SKB CAT + Tes Tambahan",
    detail: SKB_NON_CAT_NOTES[instansi] ?? "Selain CAT BKN, periksa kemungkinan tes tambahan pada pengumuman resmi instansi.",
  };
}

export type Recommendation = {
  candidate: AdvisorCandidate;
  score: number;
  badge: string;
  ratio: number | null;
  levelLabel: string | null;
  levelKey: string | null;
  skb: SkbProfile;
  reasons: string[];
  cautions: string[];
};

export type AdvisorResult = {
  totalEligible: number;
  recommendations: Recommendation[];
  relaxedNotes: string[];
};

export function parsePrioritas(v: string | undefined): Prioritas {
  return v === "longgar" || v === "gaji" || v === "kursi" ? v : "seimbang";
}

export function parseSkbPref(v: string | undefined): SkbPref {
  return v === "cat" ? "cat" : "bebas";
}

const WEIGHTS: Record<Prioritas, { ratio: number; seats: number; salary: number; skb: number }> = {
  seimbang: { ratio: 0.4, seats: 0.25, salary: 0.2, skb: 0.15 },
  longgar: { ratio: 0.58, seats: 0.22, salary: 0.08, skb: 0.12 },
  gaji: { ratio: 0.18, seats: 0.12, salary: 0.62, skb: 0.08 },
  kursi: { ratio: 0.24, seats: 0.56, salary: 0.1, skb: 0.1 },
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export function rankRecommendations(
  candidates: AdvisorCandidate[],
  competition: InstansiCompetition[],
  input: AdvisorInput,
  limit = 5,
): AdvisorResult {
  const compByName = new Map(competition.map((c) => [c.nama, c]));
  const relaxedNotes: string[] = [];

  // 1. Saringan keras STR jika pelamar tidak punya STR
  let pool = input.punyaStr ? [...candidates] : candidates.filter((c) => !c.isButuhStr);
  if (pool.length === 0) {
    if (!input.punyaStr && candidates.length > 0) {
      relaxedNotes.push("Seluruh formasi yang cocok dengan jurusanmu mewajibkan STR aktif.");
    }
    return { totalEligible: 0, recommendations: [], relaxedNotes };
  }

  // 1b. Saringan penempatan wilayah 3 lapis (tepat -> cakupan pulau -> jangan loncat ke pulau lain!)
  let lokasiMode: "none" | "exact" | "regional" = "none";
  let lokasiParent: string | null = null;
  if (input.penempatan?.trim()) {
    const tiers = expandLokasiTiers(input.penempatan);
    const exactPool = pool.filter((c) => matchesKeywords(c.lokasiFormasi, tiers.exact));
    if (exactPool.length > 0) {
      pool = exactPool;
      lokasiMode = "exact";
    } else if (tiers.regional.length > 0) {
      const regPool = pool.filter((c) => matchesKeywords(c.lokasiFormasi, tiers.regional));
      if (regPool.length > 0) {
        pool = regPool;
        lokasiMode = "regional";
        lokasiParent = tiers.parentLabel;
        relaxedNotes.push(`Belum ditemukan lokasi bertuliskan tepat ${input.penempatan.trim()} untuk jurusan ini di SSCASN, jadi kami tampilkan formasi di wilayah ${tiers.parentLabel} yang mencakup area tersebut.`);
      } else {
        relaxedNotes.push(`Belum ditemukan formasi dengan penempatan ${input.penempatan.trim()} maupun wilayah ${tiers.parentLabel} untuk jurusan ini di data SSCASN.`);
        return { totalEligible: 0, recommendations: [], relaxedNotes };
      }
    } else {
      relaxedNotes.push(`Belum ditemukan formasi dengan penempatan bertuliskan ${input.penempatan.trim()} untuk jurusan ini di data SSCASN.`);
      return { totalEligible: 0, recommendations: [], relaxedNotes };
    }
  }

  // 2. Saringan SKB Full CAT bila diminta (fallback halus bila 0 hasil)
  if (input.skb === "cat") {
    const catOnly = pool.filter((c) => getSkbProfile(c.instansi).fullCat);
    if (catOnly.length > 0) {
      pool = catOnly;
    } else {
      relaxedNotes.push("Belum ada formasi SKB 100% CAT untuk jurusan dan filter ini, jadi pilihan SKB tambahan tetap ditampilkan.");
    }
  }

  // 3. Hindari formasi 1 kursi bila diminta (fallback halus bila semua 1 kursi)
  if (input.hindariSatuKursi) {
    const multi = pool.filter((c) => c.jumlah >= 2);
    if (multi.length > 0) {
      pool = multi;
    } else {
      relaxedNotes.push("Semua formasi yang cocok saat ini hanya membuka 1 kursi per penempatan.");
    }
  }

  const maxSeats = Math.max(...pool.map((c) => c.jumlah), 2);
  const salaries = pool.map((c) => c.penghasilanMax ?? c.penghasilanMin ?? 0).filter((v) => v > 0);
  const maxSalary = Math.max(...salaries, 10_000_000);
  const minSalary = Math.min(...salaries, 4_000_000);
  const w = WEIGHTS[input.prioritas];

  const scored = pool.map((c) => {
    const comp = compByName.get(c.instansi);
    const ratio = comp?.ratio ?? null;
    const skb = getSkbProfile(c.instansi);

    // Skor rasio: makin kecil rasio makin tinggi (skala logaritmik 0,5x sampai 85x)
    const ratioScore = ratio !== null
      ? clamp01(1 - Math.log1p(ratio) / Math.log1p(85))
      : 0.45;
    // Skor kursi: logaritmik agar formasi 10-50 kursi tidak menenggelamkan semua faktor lain
    const seatScore = clamp01(Math.log1p(c.jumlah) / Math.log1p(maxSeats));
    // Skor gaji: normalisasi terhadap kisaran gaji pool
    const sal = c.penghasilanMax ?? c.penghasilanMin ?? 0;
    const salaryScore = sal > 0
      ? (maxSalary > minSalary ? clamp01((sal - minSalary) / (maxSalary - minSalary)) : 0.7)
      : 0.35;
    const skbScore = skb.fullCat ? 1 : 0.35;

    const rawScore = w.ratio * ratioScore + w.seats * seatScore + w.salary * salaryScore + w.skb * skbScore;
    const score = Math.round(rawScore * 100);

    const reasons: string[] = [];
    if (lokasiMode === "exact" && input.penempatan?.trim()) {
      reasons.push(`Lokasi penempatan cocok dengan pilihan wilayah ${input.penempatan.trim()}.`);
    } else if (lokasiMode === "regional" && lokasiParent) {
      reasons.push(`Berada di wilayah ${lokasiParent} yang paling dekat dengan pilihanmu.`);
    }
    if (ratio !== null && comp?.level) {
      if (ratio < 4) reasons.push(`Rasio instansi masih longgar di ${formatRatio(ratio)} per kursi.`);
      else if (ratio < 10) reasons.push(`Rasio instansi berada di level sedang ${formatRatio(ratio)} per kursi.`);
      else reasons.push(`Rasio instansi saat ini ${formatRatio(ratio)} dengan ${formatNumber(comp.pelamar ?? 0)} pelamar.`);
    }
    if (c.jumlah >= 5) reasons.push(`Membuka ${formatNumber(c.jumlah)} kursi sekaligus pada penempatan ini.`);
    else if (c.jumlah >= 2) reasons.push(`Menyediakan ${formatNumber(c.jumlah)} kursi sehingga tidak hanya peringkat 1 yang lolos.`);
    const gajiStr = formatGaji(c.penghasilanMin, c.penghasilanMax);
    if (gajiStr && (input.prioritas === "gaji" || sal >= 9_000_000)) {
      reasons.push(`Kisaran penghasilan tercatat ${gajiStr} per bulan.`);
    }
    if (skb.fullCat) reasons.push("Menggunakan SKB 100% CAT BKN tanpa tes fisik atau wawancara.");

    const cautions: string[] = [];
    if (c.jumlah === 1) cautions.push("Hanya tersedia 1 kursi di penempatan ini, sehingga peringkat 1 saja yang lolos.");
    if (!skb.fullCat) cautions.push(skb.detail);
    if (ratio !== null && ratio >= 25) cautions.push(`Persaingan instansi tergolong sangat ketat pada ${formatRatio(ratio)}.`);
    if (c.isButuhStr) cautions.push("Formasi ini mewajibkan STR yang masih berlaku saat mendaftar.");

    let badge = "Pilihan seimbang";
    if (input.prioritas === "longgar" && ratio !== null && ratio < 4) badge = "Peluang longgar";
    else if (input.prioritas === "gaji" && sal >= 9_000_000) badge = "Gaji tinggi";
    else if (input.prioritas === "kursi" && c.jumlah >= 5) badge = "Kuota besar";
    else if (skb.fullCat && ratio !== null && ratio < 4) badge = "Aman & Full CAT";

    return {
      candidate: c,
      score,
      badge,
      ratio,
      levelLabel: comp?.level?.label ?? null,
      levelKey: comp?.level?.key ?? null,
      skb,
      reasons: reasons.slice(0, 3),
      cautions: cautions.slice(0, 2),
    };
  });

  scored.sort((a, b) => b.score - a.score || b.candidate.jumlah - a.candidate.jumlah);

  // Jaga keberagaman instansi (maksimal 2 formasi per instansi di Top 5 bila instansi lain tersedia)
  const picked: Recommendation[] = [];
  const perIns = new Map<string, number>();
  for (const item of scored) {
    if (picked.length >= limit) break;
    const count = perIns.get(item.candidate.instansi) ?? 0;
    if (count >= 2) continue;
    picked.push(item);
    perIns.set(item.candidate.instansi, count + 1);
  }
  if (picked.length < limit) {
    const pickedIds = new Set(picked.map((p) => p.candidate.id));
    for (const item of scored) {
      if (picked.length >= limit) break;
      if (pickedIds.has(item.candidate.id)) continue;
      picked.push(item);
    }
  }
  if (picked[0]) picked[0] = { ...picked[0], badge: "Rekomendasi utama" };

  return { totalEligible: pool.length, recommendations: picked, relaxedNotes };
}

export type CompareMetric = {
  label: string;
  aText: string;
  bText: string;
  winner: "a" | "b" | "tie";
};

export type CompareVerdict = {
  a: InstansiCompetition;
  b: InstansiCompetition;
  aSkb: SkbProfile;
  bSkb: SkbProfile;
  metrics: CompareMetric[];
  summary: string;
  pickAIf: string;
  pickBIf: string;
};

export function compareTwoInstansi(a: InstansiCompetition, b: InstansiCompetition): CompareVerdict {
  const aSkb = getSkbProfile(a.nama);
  const bSkb = getSkbProfile(b.nama);

  const ratioWinner: "a" | "b" | "tie" =
    a.ratio !== null && b.ratio !== null
      ? Math.abs(a.ratio - b.ratio) < 0.15 ? "tie" : a.ratio < b.ratio ? "a" : "b"
      : "tie";
  const kursiWinner: "a" | "b" | "tie" = a.kursi === b.kursi ? "tie" : a.kursi > b.kursi ? "a" : "b";
  const aSal = a.gmax ?? a.gmin ?? 0;
  const bSal = b.gmax ?? b.gmin ?? 0;
  const gajiWinner: "a" | "b" | "tie" = aSal === bSal ? "tie" : aSal > bSal ? "a" : "b";
  const skbWinner: "a" | "b" | "tie" = aSkb.fullCat === bSkb.fullCat ? "tie" : aSkb.fullCat ? "a" : "b";

  const metrics: CompareMetric[] = [
    {
      label: "Rasio persaingan BKN",
      aText: a.ratio !== null ? `${formatRatio(a.ratio)}, ${a.level?.label.toLowerCase() ?? ""}` : "Belum dirilis",
      bText: b.ratio !== null ? `${formatRatio(b.ratio)}, ${b.level?.label.toLowerCase() ?? ""}` : "Belum dirilis",
      winner: ratioWinner,
    },
    {
      label: "Total kuota kursi",
      aText: `${formatNumber(a.kursi)} kursi di ${formatNumber(a.formasi)} formasi`,
      bText: `${formatNumber(b.kursi)} kursi di ${formatNumber(b.formasi)} formasi`,
      winner: kursiWinner,
    },
    {
      label: "Kisaran gaji per bulan",
      aText: formatGaji(a.gmin, a.gmax) ?? "Tidak dicantumkan",
      bText: formatGaji(b.gmin, b.gmax) ?? "Tidak dicantumkan",
      winner: gajiWinner,
    },
    {
      label: "Jenis ujian SKB",
      aText: aSkb.label,
      bText: bSkb.label,
      winner: skbWinner,
    },
    {
      label: "Pelamar sudah submit",
      aText: a.pelamar !== null && a.submit !== null ? `${formatNumber(a.submit)} dari ${formatNumber(a.pelamar)}, ${formatPct1(a.submit, a.pelamar)}` : "Belum dirilis",
      bText: b.pelamar !== null && b.submit !== null ? `${formatNumber(b.submit)} dari ${formatNumber(b.pelamar)}, ${formatPct1(b.submit, b.pelamar)}` : "Belum dirilis",
      winner: "tie",
    },
  ];

  const aWins: string[] = [];
  const bWins: string[] = [];
  if (ratioWinner === "a") aWins.push(`persaingan lebih longgar ${formatRatio(a.ratio!)}`);
  if (ratioWinner === "b") bWins.push(`persaingan lebih longgar ${formatRatio(b.ratio!)}`);
  if (kursiWinner === "a") aWins.push(`kuota kursi lebih besar`);
  if (kursiWinner === "b") bWins.push(`kuota kursi lebih besar`);
  if (gajiWinner === "a") aWins.push(`batas gaji lebih tinggi`);
  if (gajiWinner === "b") bWins.push(`batas gaji lebih tinggi`);
  if (skbWinner === "a") aWins.push("SKB murni CAT BKN");
  if (skbWinner === "b") bWins.push("SKB murni CAT BKN");

  const joinID = (arr: string[]) => new Intl.ListFormat("id", { type: "conjunction" }).format(arr);
  const pickAIf = aWins.length
    ? `Pilih ${a.nama} jika kamu memprioritaskan ${joinID(aWins)}.`
    : `Pilih ${a.nama} jika jabatan dan penempatannya paling sesuai dengan latar pendidikanmu.`;
  const pickBIf = bWins.length
    ? `Pilih ${b.nama} jika kamu memprioritaskan ${joinID(bWins)}.`
    : `Pilih ${b.nama} jika jabatan dan penempatannya paling sesuai dengan latar pendidikanmu.`;

  const summary = ratioWinner === "a"
    ? `Secara peluang masuk saat ini, ${a.nama} lebih longgar daripada ${b.nama}.`
    : ratioWinner === "b"
      ? `Secara peluang masuk saat ini, ${b.nama} lebih longgar daripada ${a.nama}.`
      : `Keduanya memiliki tingkat persaingan yang berimbang, jadi pertimbangkan gaji dan jenis SKB.`;

  return { a, b, aSkb, bSkb, metrics, summary, pickAIf, pickBIf };
}
