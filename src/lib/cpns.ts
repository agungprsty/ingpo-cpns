// Aturan & jadwal CASN 2026. Dipakai server dan klien (tanpa dependensi).
// Sumber: rilis BKN (pembukaan 27 Nov 2026), Surat BKN 7758/B-KS.04.01/SD/K/2026 (dikutip media),
// KepmenPANRB 674/2026 (SKD). Lihat halaman /tentang.

export type Phase = { key: string; name: string; short: string; start: string; end: string; endMax?: string; date: string; startNote?: string };

export const PHASES: Phase[] = [
  { key: "daftar", name: "Pendaftaran di SSCASN", short: "Pendaftaran", start: "2026-11-27", end: "2026-12-15", endMax: "2026-12-21", date: "27 Nov s.d. 15 atau 21 Des 2026" },
  { key: "admin", name: "Seleksi administrasi", short: "Administrasi", start: "2026-12-16", end: "2027-01-04", date: "s.d. 4 Jan 2027", startNote: "Dimulai setelah pendaftaran ditutup" },
  { key: "skd", name: "SKD berbasis komputer", short: "SKD", start: "2027-02-02", end: "2027-02-21", date: "2 s.d. 21 Feb 2027" },
  { key: "skb", name: "SKB", short: "SKB", start: "2027-03-30", end: "2027-04-06", date: "30 Mar s.d. 6 Apr 2027" },
  { key: "hasil", name: "Pengumuman hasil akhir", short: "Hasil akhir", start: "2027-04-15", end: "2027-04-20", date: "15 s.d. 20 Apr 2027" },
];

const DAY = 864e5;
/** Tanggal hari ini di WIB, format YYYY-MM-DD (bisa dibandingkan sebagai string). */
export const todayWIB = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
export const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
export const addDay = (d: string) => new Date(Date.parse(d) + DAY).toISOString().slice(0, 10);
export const tgl = (d: string, opt: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Intl.DateTimeFormat("id-ID", { ...opt, timeZone: "UTC" }).format(new Date(d));

export type PhaseState = "done" | "now" | "";
export function phaseStatus(ph: Phase, today: string): [PhaseState, string] {
  if (today > (ph.endMax ?? ph.end)) return ["done", "Selesai"];
  if (today < ph.start) return ["", ph.startNote ?? `Dimulai ${days(today, ph.start)} hari lagi, ${tgl(ph.start)}`];
  if (!ph.endMax) return ["now", `Sedang berjalan, sisa ${days(today, ph.end)} hari`];
  if (today > ph.end) return ["now", "Mungkin sudah ditutup, cek SSCASN"];
  return ["now", `Sedang berjalan, sisa ${days(today, ph.end)} atau ${days(today, ph.endMax)} hari tergantung tanggal penutupan`];
}

export function scheduleSummary(today: string) {
  const nowPh = PHASES.find((p) => phaseStatus(p, today)[0] === "now");
  const nextPh = PHASES.find((p) => phaseStatus(p, today)[0] === "");
  const skd = PHASES.find((p) => p.key === "skd")!;
  let s: string;
  if (nowPh) s = `Sekarang: ${nowPh.name}.`;
  else s = nextPh ? `Berikutnya: ${nextPh.name}.` : "Semua tahap sudah selesai.";
  if (today < skd.start) s += ` SKD dimulai ${days(today, skd.start)} hari lagi.`;
  return s;
}

export function regStatus(today: string) {
  if (today < "2026-11-27") return "Pendaftaran CASN 2026 dibuka 27 Nov 2026";
  if (today <= "2026-12-15") return "Pendaftaran CASN 2026 sedang dibuka di SSCASN";
  if (today <= "2026-12-21") return "Cek SSCASN: pendaftaran mungkin sudah ditutup";
  return "Pendaftaran CASN 2026 sudah ditutup";
}

// ---------- Jenis formasi ----------
export const JENIS_ORDER = ["UMUM", "LULUSAN TERBAIK", "PENYANDANG DISABILITAS", "PUTRA/PUTRI PAPUA"] as const;
const JENIS_LABEL: Record<string, string> = { "UMUM": "Umum", "LULUSAN TERBAIK": "Lulusan terbaik", "PENYANDANG DISABILITAS": "Disabilitas", "PUTRA/PUTRI PAPUA": "Putra/putri Papua" };
export const jenisLabel = (j: string) => JENIS_LABEL[j] ?? j;

// ---------- SKD 2026 ----------
export type SkdScores = { twk: number; tiu: number; tkp: number };
export const SKD_MAX: SkdScores = { twk: 150, tiu: 175, tkp: 225 };
type Rule = { each: SkdScores } | { total: number; tiu: number };
export const SKD_UMUM: SkdScores = { twk: 65, tiu: 80, tkp: 166 };
export const SKD_RULES: Record<string, Rule> = {
  "UMUM": { each: SKD_UMUM },
  "LULUSAN TERBAIK": { total: 311, tiu: 85 },
  "PENYANDANG DISABILITAS": { total: 286, tiu: 60 },
  "PUTRA/PUTRI PAPUA": { total: 286, tiu: 60 },
};
export function ruleText(jenis: string) {
  const r = SKD_RULES[jenis] ?? SKD_RULES.UMUM;
  return "each" in r ? `TWK ${r.each.twk}, TIU ${r.each.tiu}, dan TKP ${r.each.tkp}` : `Total ${r.total} dan TIU ${r.tiu}`;
}
export function evaluateSkd(jenis: string, n: SkdScores) {
  const r = SKD_RULES[jenis] ?? SKD_RULES.UMUM;
  const total = n.twk + n.tiu + n.tkp;
  const checks = "each" in r
    ? (Object.entries(r.each) as [keyof SkdScores, number][]).map(([k, need]) => ({ label: k.toUpperCase(), need, got: n[k] }))
    : [{ label: "Total", need: r.total, got: total }, { label: "TIU", need: r.tiu, got: n.tiu }];
  const withOk = checks.map((c) => ({ ...c, ok: c.got >= c.need }));
  return { total, checks: withOk, pass: withOk.every((c) => c.ok) };
}
