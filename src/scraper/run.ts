import { desc, eq, sql } from "drizzle-orm";
import { db } from "../db/index.ts";
import { formasi, scrapeRuns } from "../db/schema.ts";
import { eventsResponseSchema, type FormasiRow, normalizeRow, responseSchema } from "./normalize.ts";

export const EVENTS_URL = "https://api-rekrutmen.bkn.go.id/portal/api/event";
export const SPF_URL = "https://api-rekrutmen.bkn.go.id/portal/api/spf";
const SOURCE = "sscasn-spf";
const MIN_RATIO = 0.5; // pengaman: tolak kalau jumlah baris turun drastis vs run sukses terakhir
const CHUNK = 500;

export const USER_AGENTS = [
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:135.0) Gecko/20100101 Firefox/135.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14.7; rv:135.0) Gecko/20100101 Firefox/135.0",
  "Mozilla/5.0 (X11; Linux x86_64; rv:135.0) Gecko/20100101 Firefox/135.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7_4) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Safari/605.1.15",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36 Edg/133.0.0.0",
];

export function getRandomUserAgent(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

export type ScrapeResult = typeof scrapeRuns.$inferSelect;

export async function runScrape(): Promise<ScrapeResult> {
  const [run] = await db.insert(scrapeRuns).values({ source: SOURCE, status: "running" }).returning();
  const finish = async (v: Partial<ScrapeResult>) =>
    (await db.update(scrapeRuns).set({ ...v, finishedAt: new Date() }).where(eq(scrapeRuns.id, run.id)).returning())[0];

  try {
    const headers = { "User-Agent": getRandomUserAgent() };
    const fetchJson = async (url: string) => {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(120_000), cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
      return res.json();
    };

    const eventsParsed = eventsResponseSchema.safeParse(await fetchJson(EVENTS_URL));
    if (!eventsParsed.success) {
      throw new Error(`Skema event berubah: ${eventsParsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
    }

    // ponytail: seluruh response per event dimuat ke memori (~55 MB terbesar); pakai streaming parser jika > ~200 MB.
    const byId = new Map<string, FormasiRow>();
    for (const ev of eventsParsed.data.data) {
      const parsed = responseSchema.safeParse(await fetchJson(`${SPF_URL}/${encodeURIComponent(ev.event_id)}`));
      if (!parsed.success) {
        throw new Error(`Skema berubah (${ev.nama_event}): ${parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
      }
      for (const r of parsed.data.data) byId.set(r.id, normalizeRow(r));
    }

    const rows = [...byId.values()];
    const [lastOk] = await db
      .select({ fetched: scrapeRuns.fetched })
      .from(scrapeRuns)
      .where(sql`${scrapeRuns.source} = ${SOURCE} and ${scrapeRuns.status} = 'ok'`)
      .orderBy(desc(scrapeRuns.id))
      .limit(1);
    if (lastOk?.fetched && rows.length < lastOk.fetched * MIN_RATIO) {
      return finish({ status: "aborted", fetched: rows.length, error: `Baris turun ${lastOk.fetched} -> ${rows.length}` });
    }
    if (rows.length === 0) throw new Error("Response SSCASN kosong");

    const counts = await db.transaction(async (tx) => {
      const [{ locked }] = await tx.execute<{ locked: boolean }>(sql`select pg_try_advisory_xact_lock(hashtext(${SOURCE})) as locked`);
      if (!locked) throw new Error("Scrape lain sedang berjalan");

      let inserted = 0;
      for (let i = 0; i < rows.length; i += CHUNK) {
        const out = await tx
          .insert(formasi)
          .values(rows.slice(i, i + CHUNK))
          .onConflictDoUpdate({
            target: formasi.id,
            set: {
              ...Object.fromEntries(
                Object.keys(rows[0])
                  .filter((k) => k !== "id")
                  .map((k) => [k, sql.raw(`excluded.${k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase())}`)]),
              ),
              lastSeenAt: sql`now()`,
              isActive: true,
            },
          })
          .returning({ isNew: sql<boolean>`(xmax = 0)` });
        inserted += out.filter((o) => o.isNew).length;
      }
      // now() = waktu mulai transaksi, jadi baris yang tidak di-upsert di run ini pasti lebih lama.
      const gone = await tx.execute(sql`update formasi set is_active = false where is_active and last_seen_at < now()`);
      return { inserted, updated: rows.length - inserted, deactivated: gone.count };
    });

    return finish({ status: "ok", fetched: rows.length, ...counts });
  } catch (e) {
    return finish({ status: "error", error: e instanceof Error ? e.message : String(e) });
  }
}
