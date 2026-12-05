import { and, asc, desc, eq, gte, ilike, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { formasi, pelamarSnapshots, scrapeRuns } from "@/db/schema";
import { expandLokasiTiers } from "@/lib/advisor";
import { mergeInstansiWithPelamar, type PelamarSnapshot } from "@/lib/pelamar";
import { plainText } from "@/scraper/normalize";

// Semua query: hanya formasi CPNS yang aktif. Di-cache per proses dan di-invalidate lewat
// revalidateTag("formasi") setiap scrape sukses. Pemanggil WAJIB sudah di request-time
// (searchParams/params/connection()) supaya `next build` di CI tidak menyentuh DB.

const CPNS = and(eq(formasi.isActive, true), eq(formasi.jenisPengadaan, "CPNS"));
export const PAGE = 20;
export const SORTS = ["kursi", "gaji", "nama"] as const;

export type SearchParams = { pendidikan?: string; umur?: string; instansi?: string; jenis?: string; urut?: string; n?: string };
const KEYS = ["pendidikan", "umur", "instansi", "jenis", "urut", "n"] as const;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
export function parseSearchParams(sp: Record<string, string | string[] | undefined>): SearchParams {
  return Object.fromEntries(KEYS.map((k) => [k, first(sp[k])?.slice(0, 120)]).filter(([, v]) => v)) as SearchParams;
}

const listCols = {
  id: formasi.id,
  namaJabatan: formasi.namaJabatan,
  instansi: formasi.instansi,
  lokasiFormasi: formasi.lokasiFormasi,
  jumlah: formasi.jumlah,
  jenisFormasi: formasi.jenisFormasi,
  pendidikan: formasi.pendidikan,
  usiaMin: formasi.usiaMin,
  usiaMax: formasi.usiaMax,
  penghasilanMin: formasi.penghasilanMin,
  penghasilanMax: formasi.penghasilanMax,
};
export type ListRow = Awaited<ReturnType<typeof searchFormasi>>["rows"][number];

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => "\\" + c);

export async function getOptions() {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");
  const [pendidikan, instansi, jenis] = await Promise.all([
    db.execute<{ value: string; kursi: number }>(sql`select p as value, sum(jumlah)::int as kursi from formasi, unnest(pendidikan) p where ${CPNS} group by 1 order by 2 desc, 1`),
    db.execute<{ value: string; slug: string; kursi: number; formasi: number }>(sql`select instansi as value, instansi_slug as slug, sum(jumlah)::int as kursi, count(*)::int as formasi from formasi where ${CPNS} group by 1, 2 order by 3 desc`),
    db.execute<{ value: string; kursi: number; formasi: number }>(sql`select jenis_formasi as value, sum(jumlah)::int as kursi, count(*)::int as formasi from formasi where ${CPNS} group by 1`),
  ]);
  return { pendidikan: [...pendidikan], instansi: [...instansi], jenis: [...jenis] };
}

export async function getStats() {
  "use cache";
  cacheLife("minutes");
  cacheTag("formasi");
  const [[s], [run]] = await Promise.all([
    db.execute<{ formasi: number; kursi: number; instansi: number }>(sql`select count(*)::int as formasi, coalesce(sum(jumlah), 0)::int as kursi, count(distinct instansi)::int as instansi from formasi where ${CPNS}`),
    db.select({ finishedAt: scrapeRuns.finishedAt }).from(scrapeRuns).where(eq(scrapeRuns.status, "ok")).orderBy(desc(scrapeRuns.id)).limit(1),
  ]);
  return { ...s, updatedAt: run?.finishedAt ?? null };
}

export async function getFunFacts() {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");
  const [[maxGaji], [maxKursi], [maxUsia], [agg], [mostJurusan]] = await Promise.all([
    db.select({ id: formasi.id, namaJabatan: formasi.namaJabatan, instansi: formasi.instansi, gaji: sql<number>`coalesce(${formasi.penghasilanMax}, ${formasi.penghasilanMin})` })
      .from(formasi).where(and(CPNS, sql`coalesce(${formasi.penghasilanMax}, ${formasi.penghasilanMin}) is not null`))
      .orderBy(desc(sql`coalesce(${formasi.penghasilanMax}, ${formasi.penghasilanMin})`), desc(formasi.jumlah)).limit(1),
    db.select({ id: formasi.id, namaJabatan: formasi.namaJabatan, instansi: formasi.instansi, jumlah: formasi.jumlah })
      .from(formasi).where(CPNS).orderBy(desc(formasi.jumlah)).limit(1),
    db.select({ id: formasi.id, namaJabatan: formasi.namaJabatan, instansi: formasi.instansi, usiaMax: formasi.usiaMax })
      .from(formasi).where(and(CPNS, sql`${formasi.usiaMax} is not null`)).orderBy(desc(formasi.usiaMax), desc(formasi.jumlah)).limit(1),
    db.execute<{
      butuh_str: number;
      single_seat: number;
      over35_f: number;
      over35_k: number;
      slta_f: number;
      slta_k: number;
      cumlaude_f: number;
      cumlaude_k: number;
      disab_f: number;
      disab_k: number;
      papua_f: number;
      papua_k: number;
    }>(sql`
      select
        count(*) filter (where ${formasi.isButuhStr} = true)::int as butuh_str,
        count(*) filter (where ${formasi.jumlah} = 1)::int as single_seat,
        count(*) filter (where ${formasi.usiaMax} > 35)::int as over35_f,
        coalesce(sum(${formasi.jumlah}) filter (where ${formasi.usiaMax} > 35), 0)::int as over35_k,
        count(*) filter (where ${formasi.pendidikan} && array['SLTA SEDERAJAT']::text[])::int as slta_f,
        coalesce(sum(${formasi.jumlah}) filter (where ${formasi.pendidikan} && array['SLTA SEDERAJAT']::text[]), 0)::int as slta_k,
        count(*) filter (where ${formasi.jenisFormasi} = 'LULUSAN TERBAIK')::int as cumlaude_f,
        coalesce(sum(${formasi.jumlah}) filter (where ${formasi.jenisFormasi} = 'LULUSAN TERBAIK'), 0)::int as cumlaude_k,
        count(*) filter (where ${formasi.jenisFormasi} = 'PENYANDANG DISABILITAS')::int as disab_f,
        coalesce(sum(${formasi.jumlah}) filter (where ${formasi.jenisFormasi} = 'PENYANDANG DISABILITAS'), 0)::int as disab_k,
        count(*) filter (where ${formasi.jenisFormasi} = 'PUTRA/PUTRI PAPUA')::int as papua_f,
        coalesce(sum(${formasi.jumlah}) filter (where ${formasi.jenisFormasi} = 'PUTRA/PUTRI PAPUA'), 0)::int as papua_k
      from formasi where ${CPNS}
    `),
    db.select({
      id: formasi.id,
      namaJabatan: formasi.namaJabatan,
      instansi: formasi.instansi,
      jumlah: formasi.jumlah,
      jurusanCount: sql<number>`coalesce(array_length(${formasi.pendidikan}, 1), 0)::int`,
    })
      .from(formasi).where(and(CPNS, sql`${formasi.pendidikan} is not null`))
      .orderBy(desc(sql`coalesce(array_length(${formasi.pendidikan}, 1), 0)`), desc(formasi.jumlah)).limit(1),
  ]);
  return {
    maxGaji: maxGaji ?? null,
    maxKursi: maxKursi ?? null,
    maxUsia: maxUsia ?? null,
    mostJurusan: mostJurusan ?? null,
    butuhStr: agg?.butuh_str ?? 0,
    singleSeat: agg?.single_seat ?? 0,
    over35: { formasi: agg?.over35_f ?? 0, kursi: agg?.over35_k ?? 0 },
    slta: { formasi: agg?.slta_f ?? 0, kursi: agg?.slta_k ?? 0 },
    khusus: {
      cumlaude: { formasi: agg?.cumlaude_f ?? 0, kursi: agg?.cumlaude_k ?? 0 },
      disabilitas: { formasi: agg?.disab_f ?? 0, kursi: agg?.disab_k ?? 0 },
      papua: { formasi: agg?.papua_f ?? 0, kursi: agg?.papua_k ?? 0 },
    },
  };
}

export async function searchFormasi(p: SearchParams) {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");
  const where: (SQL | undefined)[] = [CPNS];
  if (p.pendidikan) {
    const P = p.pendidikan.toUpperCase();
    const exact = (await getOptions()).pendidikan.some((o) => o.value === P);
    where.push(exact ? sql`${formasi.pendidikan} @> array[${P}]::text[]` : sql`array_to_string(${formasi.pendidikan}, ' ') ilike ${`%${escapeLike(P)}%`}`);
  }
  const umur = Number(p.umur);
  if (Number.isInteger(umur) && umur > 0 && umur < 100) {
    where.push(or(sql`${formasi.usiaMin} is null`, lte(formasi.usiaMin, umur)));
    where.push(or(sql`${formasi.usiaMax} is null`, gte(formasi.usiaMax, umur)));
  }
  if (p.instansi) where.push(eq(formasi.instansi, p.instansi));
  if (p.jenis) where.push(eq(formasi.jenisFormasi, p.jenis));
  const order = {
    kursi: [desc(formasi.jumlah), asc(formasi.namaJabatan), asc(formasi.id)],
    gaji: [sql`coalesce(${formasi.penghasilanMax}, ${formasi.penghasilanMin}) desc nulls last`, desc(formasi.jumlah), asc(formasi.id)],
    nama: [asc(formasi.namaJabatan), desc(formasi.jumlah), asc(formasi.id)],
  }[(SORTS as readonly string[]).includes(p.urut ?? "") ? (p.urut as (typeof SORTS)[number]) : "kursi"];
  const n = Math.min(500, Math.max(PAGE, Number(p.n) || PAGE));
  const cond = and(...where);
  const [rows, [t]] = await Promise.all([
    db.select(listCols).from(formasi).where(cond).orderBy(...order).limit(n),
    db.select({ total: sql<number>`count(*)::int`, kursi: sql<number>`coalesce(sum(${formasi.jumlah}), 0)::int` }).from(formasi).where(cond),
  ]);
  return { rows, total: t.total, kursi: t.kursi, n };
}

export async function getAdvisorCandidates(p: { pendidikan: string; umur?: number; jenis?: string; penempatan?: string }) {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");
  const P = p.pendidikan.trim().toUpperCase();
  if (!P) return [];
  const opts = await getOptions();
  const exact = opts.pendidikan.some((o) => o.value === P);
  const baseWhere: (SQL | undefined)[] = [
    CPNS,
    exact
      ? sql`${formasi.pendidikan} @> array[${P}]::text[]`
      : sql`array_to_string(${formasi.pendidikan}, ' ') ilike ${`%${escapeLike(P)}%`}`,
  ];
  if (p.umur && Number.isInteger(p.umur) && p.umur > 0 && p.umur < 100) {
    baseWhere.push(or(sql`${formasi.usiaMin} is null`, lte(formasi.usiaMin, p.umur)));
    baseWhere.push(or(sql`${formasi.usiaMax} is null`, gte(formasi.usiaMax, p.umur)));
  }
  if (p.jenis) baseWhere.push(eq(formasi.jenisFormasi, p.jenis));

  const run = (extra?: SQL) =>
    db
      .select({ ...listCols, isButuhStr: formasi.isButuhStr })
      .from(formasi)
      .where(and(...baseWhere, extra))
      .orderBy(desc(formasi.jumlah), sql`coalesce(${formasi.penghasilanMax}, ${formasi.penghasilanMin}) desc nulls last`, asc(formasi.id))
      .limit(250);

  const { exact: exactLoc, regional: regionalLoc } = expandLokasiTiers(p.penempatan);
  if (exactLoc.length > 0) {
    const locMatch = await run(or(...exactLoc.map((k) => sql`${formasi.lokasiFormasi} ilike ${`%${escapeLike(k)}%`}`)));
    if (locMatch.length > 0) return locMatch;
    if (regionalLoc.length > 0) {
      const regMatch = await run(or(...regionalLoc.map((k) => sql`${formasi.lokasiFormasi} ilike ${`%${escapeLike(k)}%`}`)));
      if (regMatch.length > 0) return regMatch;
    }
    return [];
  }
  return run();
}

export async function getFormasi(id: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await db
    .select({ ...listCols, jobdesc: formasi.jobdesc, isButuhStr: formasi.isButuhStr, persyaratan: formasi.persyaratan, isActive: formasi.isActive, firstSeenAt: formasi.firstSeenAt, lastSeenAt: formasi.lastSeenAt })
    .from(formasi)
    .where(and(eq(formasi.id, id), eq(formasi.jenisPengadaan, "CPNS")))
    .limit(1);
  if (!row) return null;
  // Baris lama mungkin masih menyimpan tag HTML dari SSCASN.
  return { ...row, persyaratan: row.persyaratan.map((p) => ({ nama: plainText(p.nama), wajib: p.mandatory === 1 })) };
}
export type FormasiDetail = NonNullable<Awaited<ReturnType<typeof getFormasi>>>;

export async function getSimilar(id: string, namaJabatan: string, instansi: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");
  const base = and(CPNS, ne(formasi.id, id));
  const sameJab = await db.select(listCols).from(formasi).where(and(base, ilike(formasi.namaJabatan, escapeLike(namaJabatan)))).orderBy(desc(formasi.jumlah)).limit(5);
  if (sameJab.length >= 5) return sameJab;
  const sameIns = await db.select(listCols).from(formasi)
    .where(and(base, eq(formasi.instansi, instansi), sql`lower(${formasi.namaJabatan}) <> lower(${namaJabatan})`))
    .orderBy(desc(formasi.jumlah)).limit(5 - sameJab.length);
  return [...sameJab, ...sameIns];
}

export const NEW_DAYS = 3;
export async function getInstansiSummaries() {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");
  // baru: pertama muncul setelah muatan awal scraper dan dalam NEW_DAYS hari terakhir
  const base = await db.execute<{ nama: string; slug: string; formasi: number; kursi: number; gmin: number | null; gmax: number | null; baru: boolean }>(
    sql`select instansi as nama, instansi_slug as slug, count(*)::int as formasi, sum(jumlah)::int as kursi,
        min(penghasilan_min)::bigint as gmin, max(coalesce(penghasilan_max, penghasilan_min))::bigint as gmax,
        min(first_seen_at) > (select min(first_seen_at) from formasi) + interval '1 hour'
          and min(first_seen_at) > now() - make_interval(days => ${NEW_DAYS}) as baru
        from formasi where ${CPNS} group by 1, 2 order by 4 desc`);
  return [...base].map((b, i) => ({
    ...b,
    gmin: b.gmin == null ? null : Number(b.gmin),
    gmax: b.gmax == null ? null : Number(b.gmax),
    rank: i + 1,
  }));
}

export async function getDokumenFrequency() {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");
  const rows = await db.execute<{ nama: string; formasi: number }>(
    sql`select p->>'nama' as nama, count(distinct formasi.id)::int as formasi from formasi, jsonb_array_elements(formasi.persyaratan) p where ${CPNS} group by 1`,
  );
  // Gabungkan varian teks yang hanya beda tag HTML (baris lama).
  const merged = new Map<string, number>();
  for (const r of rows) merged.set(plainText(r.nama), (merged.get(plainText(r.nama)) ?? 0) + r.formasi);
  return [...merged].map(([nama, n]) => ({ nama, formasi: n })).sort((a, b) => b.formasi - a.formasi);
}

export async function getLatestPelamar(): Promise<PelamarSnapshot | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("pelamar");
  const [latest] = await db
    .select({ asOf: pelamarSnapshots.asOf, asOfLabel: pelamarSnapshots.asOfLabel })
    .from(pelamarSnapshots)
    .orderBy(desc(pelamarSnapshots.asOf))
    .limit(1);
  if (!latest) return null;
  const rows = await db
    .select({ instansi: pelamarSnapshots.instansi, pelamar: pelamarSnapshots.pelamar, submit: pelamarSnapshots.submit })
    .from(pelamarSnapshots)
    .where(eq(pelamarSnapshots.asOf, latest.asOf))
    .orderBy(desc(pelamarSnapshots.submit));
  return { asOf: latest.asOf, asOfLabel: latest.asOfLabel, rows };
}

export async function getInstansiCompetition() {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi", "pelamar");
  const [list, snap] = await Promise.all([getInstansiSummaries(), getLatestPelamar()]);
  const merged = mergeInstansiWithPelamar(list, snap?.rows ?? []);
  return {
    ...merged,
    asOf: snap?.asOf ?? null,
    asOfLabel: snap?.asOfLabel ?? null,
  };
}

export async function getSitemapEntries() {
  "use cache";
  cacheLife("hours");
  cacheTag("formasi");
  return db.select({ id: formasi.id, lastSeenAt: formasi.lastSeenAt }).from(formasi).where(CPNS);
}
