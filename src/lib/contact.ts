// Validasi formulir kontak. Dipakai di browser (umpan balik cepat) dan di server (penjaga sebenarnya).

export const TOPICS = [["koreksi", "Koreksi data"], ["saran", "Saran"], ["kerja-sama", "Kerja sama"], ["lainnya", "Lainnya"]] as const;
export type Topik = (typeof TOPICS)[number][0];
export const topikLabel = (t: string) => TOPICS.find(([v]) => v === t)?.[1] ?? t;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PESAN_MIN = 20;
export const PESAN_MAX = 5000;
const MAX = { nama: 100, email: 200, formasi: 300, jurusan: 200 };

export function emailError(v: string) {
  if (!v) return "Isi alamat email.";
  if (v.length > MAX.email || !EMAIL_RE.test(v)) return "Format email belum benar, contoh: nama@gmail.com.";
  return "";
}
export function pesanError(v: string) {
  const n = v.trim().length;
  if (n < PESAN_MIN) return `Pesan terlalu pendek: ${n} dari minimal ${PESAN_MIN} karakter.`;
  if (n > PESAN_MAX) return `Pesan terlalu panjang: ${n} dari maksimal ${PESAN_MAX} karakter.`;
  return "";
}

export type ContactValues = { topik: string; nama: string; email: string; formasi: string; pesan: string };
export type ContactErrors = Partial<Record<"email" | "pesan", string>>;

/** Rapikan isian mentah lalu periksa. `data` hanya ada bila semua isian sah. */
export function validateContact(raw: Partial<Record<keyof ContactValues, unknown>>) {
  const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const topik = String(raw.topik ?? "");
  const values: ContactValues = {
    topik: TOPICS.some(([v]) => v === topik) ? topik : "lainnya",
    nama: str(raw.nama, MAX.nama),
    email: String(raw.email ?? "").trim(),
    formasi: str(raw.formasi, MAX.formasi),
    pesan: String(raw.pesan ?? "").trim(),
  };
  const errors: ContactErrors = {};
  if (emailError(values.email)) errors.email = emailError(values.email);
  if (pesanError(values.pesan)) errors.pesan = pesanError(values.pesan);
  const ok = !errors.email && !errors.pesan;
  return { values, errors, data: ok ? { ...values, nama: values.nama || null, formasi: values.topik === "koreksi" && values.formasi ? values.formasi : null } : null };
}

/** Validasi dan normalisasi isian formulir langganan email. */
export function validateSubscribe(raw: { email?: unknown; jurusan?: unknown }) {
  const email = String(raw.email ?? "").trim().toLowerCase();
  const error = emailError(email);
  const jurusan = String(raw.jurusan ?? "").trim().slice(0, MAX.jurusan) || null;
  return { email, error, data: error ? null : { email, jurusan } };
}
