import { eq } from "drizzle-orm";
import { db } from "@/db";
import { events, formasi } from "@/db/schema";
import { cleanEvent, deviceOf, formasiIdOf, isBot, searchFilters, visitorId } from "@/lib/analytics-core";
import { createLimiter } from "@/lib/auth-core";
import { todayWIB } from "@/lib/cpns";
import { SITE_URL } from "@/lib/format";

// Penerima analitik pihak pertama (dikirim navigator.sendBeacon dari situs publik).
const SITE_HOST = new URL(SITE_URL).hostname.replace(/^www\./, "");
const SECRET = process.env.ADMIN_SESSION_SECRET || process.env.CRON_SECRET || "anticpns";
// Longgar karena operator seluler memakai CGNAT, namun tetap menahan banjir tulis DB per IP.
// shortcut: pembatas di memori proses; cukup untuk satu instance, pindah ke Redis bila diskalakan.
const limiter = createLimiter(500, 10 * 60 * 1000);
const none = (status = 204) => new Response(null, { status });

export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (isBot(ua)) return none();
  const origin = req.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.get("host")) return none(403); // hanya dari situs ini
    } catch { return none(403); }
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
  if (limiter.blockedFor(ip)) return none(429);
  limiter.fail(ip);
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 2000) return none(413);
  const body = await req.text();
  if (body.length > 2000) return none(413);
  let raw: unknown;
  try { raw = JSON.parse(body); } catch { return none(400); }
  const ev = raw && typeof raw === "object" ? cleanEvent(raw, SITE_HOST) : null;
  if (!ev) return none(400);
  const f = searchFilters(ev.path);
  const fid = formasiIdOf(ev.path);
  const instansi = fid ? (await db.select({ i: formasi.instansi }).from(formasi).where(eq(formasi.id, fid)).limit(1))[0]?.i ?? null : f.instansi;
  await db.insert(events).values({ ...ev, visitor: visitorId(todayWIB(), ip, ua, SECRET), device: deviceOf(ua), instansi, jurusan: f.jurusan });
  return none();
}
