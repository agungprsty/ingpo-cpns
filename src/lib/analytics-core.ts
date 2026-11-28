// Logika murni analitik (tanpa Next/DB) agar mudah dites.
import { createHash } from "node:crypto";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|axios|node-fetch|go-http|lighthouse/i;
export const isBot = (ua: string) => !ua || BOT.test(ua);
export const deviceOf = (ua: string) => (/mobi|android|iphone|ipad/i.test(ua) ? "mobile" : "desktop");

/** Id pengunjung harian: hash satu arah, IP tidak pernah disimpan. Berganti tiap hari WIB. */
export function visitorId(dayWIB: string, ip: string, ua: string, secret: string) {
  return createHash("sha256").update(`${dayWIB}|${ip}|${ua}|${secret}`).digest("base64url").slice(0, 16);
}

export type RawEvent = { type?: unknown; path?: unknown; ref?: unknown; target?: unknown; label?: unknown };
export type CleanEvent = { type: "view" | "click"; path: string; ref: string | null; target: string | null; label: string | null };

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Validasi kiriman dari browser. null = tolak. */
export function cleanEvent(raw: RawEvent, siteHost: string): CleanEvent | null {
  if (raw.type !== "view" && raw.type !== "click") return null;
  const path = text(raw.path, 300);
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/admin") || path.startsWith("/api")) return null;
  // ref hanya dikirim pada halaman pertama kunjungan: "direct" = dibuka langsung tanpa perujuk
  let ref: string | null = raw.ref === "direct" ? "langsung" : null;
  if (!ref) try {
    const host = new URL(text(raw.ref, 500)).hostname.replace(/^www\./, "");
    if (host && host !== siteHost) ref = host; // hanya perujuk dari luar situs
  } catch { /* bukan URL */ }
  if (raw.type === "view") return { type: "view", path, ref, target: null, label: null };
  return { type: "click", path, ref: null, target: text(raw.target, 300) || null, label: text(raw.label, 80) || null };
}

const UUID = /^\/formasi\/([0-9a-f-]{36})$/i;
/** Id formasi bila halaman adalah detail formasi. */
export const formasiIdOf = (path: string) => UUID.exec(path.split("?")[0])?.[1] ?? null;
/** Filter instansi & jurusan dari halaman pencarian. */
export function searchFilters(path: string) {
  const [p, q = ""] = path.split("?");
  if (p !== "/formasi") return { instansi: null, jurusan: null };
  const sp = new URLSearchParams(q);
  return { instansi: sp.get("instansi")?.slice(0, 200) || null, jurusan: sp.get("pendidikan")?.toUpperCase().slice(0, 200) || null };
}
