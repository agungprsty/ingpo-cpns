import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";

// Kueri analitik untuk dashboard admin. Selalu segar (tanpa cache), batas hari mengikuti WIB.
export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];
export const parseRange = (v: unknown): Range => (RANGES as readonly number[]).includes(Number(v)) ? (Number(v) as Range) : 30;

const TZ = sql.raw("'Asia/Jakarta'");
const todayWib = sql`(now() at time zone ${TZ})::date`;
/** awal rentang (timestamptz) `days` hari WIB ke belakang, termasuk hari ini; offset menggeser ke periode sebelumnya */
// parameter wajib ::int; tanpa itu Postgres menebak tipe date dan date - date jadi integer
const startOf = (days: number, offset = 0) => sql`((${todayWib} - ${days - 1 + offset}::int) at time zone ${TZ})`;
const inRange = (days: number) => sql`ts >= ${startOf(days)}`;
const pageKey = sql`case when path ~ '^/formasi/[0-9a-fA-F-]{36}' then '/formasi/[id]' else split_part(path, '?', 1) end`;

export const PAGE_LABEL: Record<string, string> = {
  "/": "Beranda", "/formasi": "Cari formasi", "/formasi/[id]": "Detail formasi", "/instansi": "Instansi",
  "/jadwal": "Jadwal", "/skd": "SKD", "/tentang": "Tentang", "/kontak": "Kontak",
};

export type Row = { key: string; n: number; visitors: number };
const rows = async (q: SQL) => [...(await db.execute<Row>(q))];

export async function getOverview(days: Range) {
  const [[now], [prev], perDay, perHour, devices] = await Promise.all([
    db.execute<{ views: number; visitors: number; clicks: number }>(sql`
      select count(*) filter (where type = 'view')::int as views,
             count(distinct visitor) filter (where type = 'view')::int as visitors,
             count(*) filter (where type = 'click')::int as clicks
      from events where ${inRange(days)}`),
    db.execute<{ views: number; visitors: number; clicks: number }>(sql`
      select count(*) filter (where type = 'view')::int as views,
             count(distinct visitor) filter (where type = 'view')::int as visitors,
             count(*) filter (where type = 'click')::int as clicks
      from events where ts >= ${startOf(days, days)} and ts < ${startOf(days)}`),
    // id pengunjung berganti tiap hari, jadi distinct per hari = pengunjung unik harian
    db.execute<{ day: string; visitors: number; views: number }>(sql`
      select to_char(d, 'YYYY-MM-DD') as day, coalesce(x.visitors, 0)::int as visitors, coalesce(x.views, 0)::int as views
      from generate_series(${todayWib} - ${days - 1}::int, ${todayWib}, interval '1 day') d
      left join (select (ts at time zone ${TZ})::date as day, count(distinct visitor) as visitors, count(*) as views
                 from events where type = 'view' and ${inRange(days)} group by 1) x on x.day = d::date
      order by d`),
    db.execute<{ hour: number; views: number }>(sql`
      select h as hour, coalesce(x.views, 0)::int as views
      from generate_series(0, 23) h
      left join (select extract(hour from ts at time zone ${TZ})::int as hour, count(*) as views
                 from events where type = 'view' and ${inRange(days)} group by 1) x on x.hour = h
      order by h`),
    db.execute<{ device: string; visitors: number }>(sql`
      select device, count(distinct visitor)::int as visitors from events where type = 'view' and ${inRange(days)} group by 1 order by 2 desc`),
  ]);
  return { now, prev, perDay: [...perDay], perHour: [...perHour], devices: [...devices] };
}

export const topPages = (days: Range, limit: number) => rows(sql`
  select ${pageKey} as key, count(*)::int as n, count(distinct visitor)::int as visitors
  from events where type = 'view' and ${inRange(days)} group by 1 order by 2 desc, 1 limit ${limit}`);

export const topInstansi = (days: Range, limit: number) => rows(sql`
  select instansi as key, count(*)::int as n, count(distinct visitor)::int as visitors
  from events where type = 'view' and instansi is not null and ${inRange(days)} group by 1 order by 2 desc, 1 limit ${limit}`);

export const topJurusan = (days: Range, limit: number) => rows(sql`
  select jurusan as key, count(*)::int as n, count(distinct visitor)::int as visitors
  from events where type = 'view' and jurusan is not null and ${inRange(days)} group by 1 order by 2 desc, 1 limit ${limit}`);

export const topReferrers = (days: Range, limit: number) => rows(sql`
  select ref as key, count(*)::int as n, count(distinct visitor)::int as visitors
  from events where type = 'view' and ref is not null and ${inRange(days)} group by 1 order by 2 desc, 1 limit ${limit}`);

export async function topFormasi(days: Range, limit: number) {
  return [...(await db.execute<{ id: string; jabatan: string; instansi: string; n: number; visitors: number }>(sql`
    select f.id, f.nama_jabatan as jabatan, f.instansi, count(*)::int as n, count(distinct e.visitor)::int as visitors
    from events e join formasi f on f.id::text = substring(e.path from '^/formasi/([0-9a-fA-F-]{36})')
    where e.type = 'view' and ${inRange(days)}
    group by f.id, f.nama_jabatan, f.instansi order by 4 desc, 2 limit ${limit}`))];
}

export async function topClicks(days: Range, limit: number) {
  const target = sql`case when target ~ '^/formasi/[0-9a-fA-F-]{36}' then '/formasi/[id]' else split_part(coalesce(target, ''), '?', 1) end`;
  return [...(await db.execute<{ label: string; target: string; n: number; visitors: number }>(sql`
    select coalesce(label, '(tanpa teks)') as label, ${target} as target, count(*)::int as n, count(distinct visitor)::int as visitors
    from events where type = 'click' and ${inRange(days)} group by 1, 2 order by 3 desc, 1 limit ${limit}`))];
}
