import { and, asc, desc, eq, getTableColumns, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { formasi, scrapeRuns } from "@/db/schema";

// Semua fungsi di sini di-cache per proses (VPS = 1 proses Node yang hidup terus) dan
// di-invalidate lewat revalidateTag("formasi") setiap scrape sukses.
// Pemanggil WAJIB sudah di request-time (searchParams/params/connection()) supaya
// `next build` di CI tidak menyentuh DB.

export const PAGE_SIZE = 20;

export type SearchParams = {
  q?: string;
  pendidikan?: string;
  instansi?: string;
  lokasi?: string;
  pengadaan?: string;
  jenis?: string;
  umur?: string;
  page?: string;
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export function parseSearchParams(sp: Record<string, string | string[] | undefined>): SearchParams {
  const keys = ["q", "pendidikan", "instansi", "lokasi", "pengadaan", "jenis", "umur", "page"] as const;
  return Object.fromEntries(keys.map((k) => [k, first(sp[k])]).filter(([, v]) => v)) as SearchParams;
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => "\\" + c);

export async function searchFormasi(p: SearchParams) {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");

  const where: (SQL | undefined)[] = [eq(formasi.isActive, true)];
  if (p.q) {
    const like = `%${escapeLike(p.q.slice(0, 100))}%`;
    where.push(
      or(
        ilike(formasi.namaJabatan, like),
        ilike(formasi.instansi, like),
        ilike(formasi.lokasiFormasi, like),
        sql`array_to_string(${formasi.pendidikan}, ' ') ilike ${like}`,
      ),
    );
  }
  if (p.pendidikan) where.push(sql`${formasi.pendidikan} @> array[${p.pendidikan}]::text[]`);
  if (p.instansi) where.push(eq(formasi.instansiSlug, p.instansi));
  if (p.lokasi) where.push(eq(formasi.lokasiFormasi, p.lokasi));
  if (p.pengadaan) where.push(eq(formasi.jenisPengadaan, p.pengadaan));
  if (p.jenis) where.push(eq(formasi.jenisFormasi, p.jenis));
  const umur = Number(p.umur);
  if (Number.isInteger(umur) && umur > 0 && umur < 100) {
    where.push(or(sql`${formasi.usiaMin} is null`, lte(formasi.usiaMin, umur)));
    where.push(or(sql`${formasi.usiaMax} is null`, gte(formasi.usiaMax, umur)));
  }

  const page = Math.max(1, Math.min(500, Number(p.page) || 1));
  const cond = and(...where);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: formasi.id,
        namaJabatan: formasi.namaJabatan,
        instansi: formasi.instansi,
        instansiSlug: formasi.instansiSlug,
        lokasiFormasi: formasi.lokasiFormasi,
        jenisPengadaan: formasi.jenisPengadaan,
        jenisFormasi: formasi.jenisFormasi,
        pendidikan: formasi.pendidikan,
        jumlah: formasi.jumlah,
        penghasilanMin: formasi.penghasilanMin,
        penghasilanMax: formasi.penghasilanMax,
        isNew: sql<boolean>`${formasi.firstSeenAt} > now() - interval '1 day'`,
      })
      .from(formasi)
      .where(cond)
      .orderBy(desc(formasi.jumlah), asc(formasi.namaJabatan), asc(formasi.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ total: sql<number>`count(*)::int` }).from(formasi).where(cond),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getFormasi(id: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { raw, ...cols } = getTableColumns(formasi); // raw tidak perlu untuk render
  const [row] = await db.select(cols).from(formasi).where(eq(formasi.id, id)).limit(1);
  return row ?? null;
}

export type FormasiDetail = NonNullable<Awaited<ReturnType<typeof getFormasi>>>;

const distinct = (col: SQL) =>
  db.execute<{ v: string }>(sql`select distinct ${col} as v from formasi where is_active order by 1`).then((r) => r.map((x) => x.v));

export async function getFilterOptions() {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");
  const [pendidikan, lokasi, pengadaan, jenis, instansi] = await Promise.all([
    distinct(sql`unnest(pendidikan)`),
    distinct(sql`lokasi_formasi`),
    distinct(sql`jenis_pengadaan`),
    distinct(sql`jenis_formasi`),
    db.execute<{ nama: string; slug: string; jumlah: number; baris: number }>(
      sql`select instansi as nama, instansi_slug as slug, sum(jumlah)::int as jumlah, count(*)::int as baris
          from formasi where is_active group by 1, 2 order by 3 desc`,
    ),
  ]);
  return { pendidikan, lokasi, pengadaan, jenis, instansi: [...instansi] };
}

export async function getStats() {
  "use cache";
  cacheLife("minutes");
  cacheTag("formasi");
  const [[s], [run]] = await Promise.all([
    db.execute<{ baris: number; kuota: number; instansi: number }>(
      sql`select count(*)::int as baris, coalesce(sum(jumlah), 0)::int as kuota, count(distinct instansi)::int as instansi
          from formasi where is_active`,
    ),
    db
      .select({ finishedAt: scrapeRuns.finishedAt })
      .from(scrapeRuns)
      .where(eq(scrapeRuns.status, "ok"))
      .orderBy(desc(scrapeRuns.id))
      .limit(1),
  ]);
  return { ...s, updatedAt: run?.finishedAt ?? null };
}

export async function getSitemapEntries() {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");
  const [rows, inst] = await Promise.all([
    db.select({ id: formasi.id, lastSeenAt: formasi.lastSeenAt }).from(formasi).where(eq(formasi.isActive, true)),
    db.execute<{ slug: string }>(sql`select distinct instansi_slug as slug from formasi where is_active`),
  ]);
  return { formasi: rows, instansi: inst.map((r) => r.slug) };
}
