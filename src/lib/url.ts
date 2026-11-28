export type Query = Partial<Record<"pendidikan" | "umur" | "instansi" | "jenis" | "urut" | "n", string | number | undefined>>;

/** /formasi?pendidikan=...; parameter kosong dibuang. Dipakai server & klien. */
export function formasiUrl(q: Query = {}) {
  const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)])).toString();
  return qs ? `/formasi?${qs}` : "/formasi";
}

export const LAST_QUERY_KEY = "ingpo-last-query";
