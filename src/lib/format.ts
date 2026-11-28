const rp = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("id-ID");
const dt = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export const formatNumber = (n: number) => num.format(n);
export const formatDate = (d: Date | string) => dt.format(new Date(d)) + " WIB";

export function formatGaji(min: number | null, max: number | null) {
  if (min == null && max == null) return null;
  if (min != null && max != null && min !== max) return `${rp.format(min)} – ${rp.format(max)}`;
  return rp.format((min ?? max)!);
}

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const SSCASN_URL = "https://sscasn.bkn.go.id/daftar-formasi/";
