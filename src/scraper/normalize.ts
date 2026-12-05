import { z } from "zod";

// Batas kepercayaan: response SSCASN tidak terdokumentasi, jadi divalidasi ketat di field inti
// dan longgar (nullish) di field pelengkap supaya perubahan kecil tidak mematikan scraper.
const persyaratanSchema = z.looseObject({ nama: z.string(), mandatory: z.number().nullish() });

const rowSchema = z.looseObject({
  id: z.uuid(),
  event_id: z.uuid(),
  nama_event: z.string(),
  instansi: z.string().min(1),
  jenis_pengadaan: z.string(),
  jenis_formasi: z.string(),
  jabatan_kode: z.string(),
  nama_jabatan: z.string().min(1),
  lokasi_formasi: z.string(),
  nama_pendidikan: z.string().nullish(),
  group_pendidikan: z.string().nullish(),
  jumlah: z.number().int().nonnegative(),
  usia_min: z.number().int().nullish(),
  usia_max: z.number().int().nullish(),
  penghasilan_min: z.number().nullish(),
  penghasilan_max: z.number().nullish(),
  is_butuh_str: z.union([z.string(), z.number(), z.boolean()]).nullish(),
  is_disabilitas: z.union([z.string(), z.number(), z.boolean()]).nullish(),
  jobdesc: z.string().nullish(),
  persyaratan: z.array(persyaratanSchema).nullish(),
});

export const eventsResponseSchema = z.object({
  error: z.literal(false),
  data: z.array(z.looseObject({ event_id: z.uuid(), nama_event: z.string().min(1) })).min(1),
});

export const responseSchema = z.object({ error: z.literal(false), data: z.array(rowSchema) });

export type SourceRow = z.infer<typeof rowSchema>;

const splitPipe = (s: string | null | undefined) =>
  s ? [...new Set(s.split("|").map((x) => x.trim()).filter(Boolean))] : [];

const flag = (v: string | number | boolean | null | undefined) =>
  v == null || v === "" ? null : v === true || v === 1 || v === "1";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };
/** Teks persyaratan SSCASN memuat tag HTML (mis. <b>); simpan sebagai teks polos. */
export const plainText = (s: string) =>
  s.replace(/<[^>]+>/g, "").replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e: string) => ENTITIES[e]).replace(/\s+/g, " ").trim();

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function normalizeRow(r: SourceRow) {
  return {
    id: r.id,
    eventId: r.event_id,
    namaEvent: r.nama_event.trim(),
    instansi: r.instansi.trim(),
    instansiSlug: slugify(r.instansi),
    jenisPengadaan: r.jenis_pengadaan.trim(),
    jenisFormasi: r.jenis_formasi.trim(),
    jabatanKode: r.jabatan_kode,
    namaJabatan: r.nama_jabatan.trim(),
    lokasiFormasi: r.lokasi_formasi.trim(),
    pendidikan: splitPipe(r.nama_pendidikan),
    groupPendidikan: splitPipe(r.group_pendidikan),
    jumlah: r.jumlah,
    usiaMin: r.usia_min ?? null,
    usiaMax: r.usia_max ?? null,
    penghasilanMin: r.penghasilan_min ?? null,
    penghasilanMax: r.penghasilan_max ?? null,
    isButuhStr: flag(r.is_butuh_str),
    isDisabilitas: flag(r.is_disabilitas),
    jobdesc: r.jobdesc?.trim() || null,
    persyaratan: (r.persyaratan ?? []).map((p) => ({ nama: plainText(p.nama), mandatory: p.mandatory ?? 0 })),
    raw: r,
  };
}

export type FormasiRow = ReturnType<typeof normalizeRow>;
