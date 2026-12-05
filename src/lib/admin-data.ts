import { asc, desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { messages, pelamarSnapshots, scrapeRuns, subscribers } from "@/db/schema";

// Data dashboard admin: SELALU segar (tanpa "use cache"), dibaca saat request.
const CPNS = sql`is_active and jenis_pengadaan = 'CPNS'`;

export async function getDashboard() {
  const [runs, pengadaan, fresh, perDay, perIns, quality, nonaktif, dbSize, unread, pelamarHist] = await Promise.all([
    db.select().from(scrapeRuns).orderBy(desc(scrapeRuns.id)).limit(15),
    db.execute<{ pengadaan: string; formasi: number; kursi: number }>(
      sql`select jenis_pengadaan as pengadaan, count(*)::int as formasi, sum(jumlah)::int as kursi from formasi where is_active group by 1 order by 1`),
    db.execute<{ h24: number; d7: number }>(
      sql`select count(*) filter (where first_seen_at > now() - interval '24 hours')::int as h24,
                 count(*) filter (where first_seen_at > now() - interval '7 days')::int as d7
          from formasi where ${CPNS}`),
    db.execute<{ hari: string; formasi: number }>(
      sql`select to_char(d, 'YYYY-MM-DD') as hari, coalesce(n, 0)::int as formasi
          from generate_series((now() at time zone 'Asia/Jakarta')::date - 13, (now() at time zone 'Asia/Jakarta')::date, interval '1 day') d
          left join (select (first_seen_at at time zone 'Asia/Jakarta')::date as day, count(*) as n from formasi where jenis_pengadaan = 'CPNS' group by 1) x on x.day = d::date
          order by d`),
    db.execute<{ instansi: string; formasi: number; kursi: number; baru: number }>(
      sql`select instansi, count(*)::int as formasi, sum(jumlah)::int as kursi,
                 count(*) filter (where first_seen_at > now() - interval '24 hours')::int as baru
          from formasi where ${CPNS} group by 1 order by 3 desc`),
    db.execute<{ total: number; tanpa_jurusan: number; tanpa_gaji: number; tanpa_usia: number; tanpa_tugas: number }>(
      sql`select count(*)::int as total,
                 count(*) filter (where cardinality(pendidikan) = 0)::int as tanpa_jurusan,
                 count(*) filter (where penghasilan_min is null)::int as tanpa_gaji,
                 count(*) filter (where usia_min is null and usia_max is null)::int as tanpa_usia,
                 count(*) filter (where jobdesc is null)::int as tanpa_tugas
          from formasi where ${CPNS}`),
    db.execute<{ n: number }>(sql`select count(*)::int as n from formasi where not is_active and jenis_pengadaan = 'CPNS'`),
    db.execute<{ size: string }>(sql`select pg_size_pretty(pg_database_size(current_database())) as size`),
    unreadCount(),
    db.execute<{ as_of: Date; as_of_label: string; instansi: number; pelamar: number; submit: number }>(
      sql`select as_of, max(as_of_label) as as_of_label, count(*)::int as instansi, sum(pelamar)::int as pelamar, sum(submit)::int as submit
          from ${pelamarSnapshots} group by 1 order by 1 desc limit 10`),
  ]);
  const lastOk = runs.find((r) => r.status === "ok") ?? null;
  const now = Date.now();
  const minutesSinceOk = lastOk?.finishedAt ? Math.round((now - lastOk.finishedAt.getTime()) / 60000) : null;
  const latest = runs[0];
  let health: { level: "ok" | "warn" | "error"; title: string };
  if (!lastOk) health = { level: "error", title: "Belum ada scrape yang sukses" };
  else if (latest && latest.status !== "ok") health = { level: "warn", title: "Scrape terakhir tidak berhasil" };
  else if (minutesSinceOk !== null && minutesSinceOk > 150) health = { level: "warn", title: "Data tertinggal" }; // cron tiap jam; >2 run terlewat
  else health = { level: "ok", title: "Scraper sehat" };
  return {
    health,
    minutesSinceOk,
    runs: runs.map((r) => ({ ...r, durationS: r.finishedAt ? Math.max(0, Math.round((r.finishedAt.getTime() - r.startedAt.getTime()) / 1000)) : null })),
    lastOk,
    okRate: { ok: runs.filter((r) => r.status === "ok").length, total: runs.length },
    pengadaan: [...pengadaan],
    fresh: fresh[0],
    perDay: [...perDay],
    perIns: [...perIns],
    quality: quality[0],
    nonaktif: nonaktif[0].n,
    dbSize: dbSize[0].size,
    unread,
    pelamarHist: [...pelamarHist],
  };
}
export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;

export async function unreadCount() {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(messages).where(sql`${messages.handledAt} is null`);
  return r.n;
}

/** Belum ditangani: semua (hingga 200), terbaru di atas. Selesai: 50 yang terakhir ditangani. */
export async function getInbox(status: "baru" | "selesai") {
  const q = status === "baru"
    ? db.select().from(messages).where(sql`${messages.handledAt} is null`).orderBy(desc(messages.createdAt), asc(messages.id)).limit(200)
    : db.select().from(messages).where(sql`${messages.handledAt} is not null`).orderBy(desc(messages.handledAt), asc(messages.id)).limit(50);
  const [items, unread] = await Promise.all([q, unreadCount()]);
  return { items, unread };
}
export type Inbox = Awaited<ReturnType<typeof getInbox>>["items"];

// shortcut: tanpa paginasi, 500 terbaru saja; tambah paginasi kalau subscriber melewati itu.
export async function getSubscribers() {
  const [items, [{ total }]] = await Promise.all([
    db.select().from(subscribers).orderBy(desc(subscribers.createdAt), desc(subscribers.id)).limit(500),
    db.select({ total: sql<number>`count(*)::int` }).from(subscribers),
  ]);
  return { items, total };
}
