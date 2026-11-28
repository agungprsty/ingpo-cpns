const num = new Intl.NumberFormat("id-ID");
const dec2 = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatNumber = (n: number) => num.format(n);
export const pct = (part: number, whole: number) => `${((part / whole) * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;

/** "Rp7,66–8,30 jt" (juta rupiah per bulan), atau null bila tidak dicantumkan. */
export function formatGaji(min: number | null, max: number | null) {
  if (min == null) return null;
  const lo = dec2.format(min / 1e6);
  if (!max || max === min) return `Rp${lo} jt`;
  return `Rp${lo}–${dec2.format(max / 1e6)} jt`;
}

export const formatUsia = (min: number | null, max: number | null) =>
  min == null && max == null ? null : `${min ?? "?"}–${max ?? "?"} tahun`;

/** "28 Nov 2026 pukul 09.55 WIB" */
export function formatSnapshot(d: Date | string) {
  const at = new Date(d);
  const date = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }).format(at);
  const time = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(at);
  return `${date} pukul ${time} WIB`;
}

export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export const sameText = (a: string, b: string) => norm(a) === norm(b);

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""); // string kosong dianggap tidak diisi
export const SSCASN_URL = "https://sscasn.bkn.go.id/daftar-formasi/";
