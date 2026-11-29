// Inti autentikasi admin (tanpa dependensi Next, bisa dites dengan node --test).
// Satu akun dari env: ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_SESSION_SECRET.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 jam

export type AdminEnv = { username?: string; password?: string; secret?: string };

/** Admin hanya aktif bila ketiga variabel terisi dan secret cukup panjang. */
export function adminConfigured(env: AdminEnv) {
  return Boolean(env.username && env.password && env.secret && env.secret.length >= 32);
}

// Bandingkan lewat hash agar panjang sama dan waktu konstan (tidak bocor lewat timing).
const digest = (s: string) => createHash("sha256").update(s).digest();
const safeEqual = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

export function checkCredentials(env: AdminEnv, username: string, password: string) {
  if (!adminConfigured(env)) return false;
  // Evaluasi keduanya (tanpa short-circuit) agar waktu respons tidak membedakan username salah/benar.
  const u = safeEqual(username, env.username!);
  const p = safeEqual(password, env.password!);
  return u && p;
}

const sign = (secret: string, payload: string) => createHmac("sha256", secret).update(payload).digest("base64url");

/** Token sesi: base64url({u,exp}).HMAC. */
export function createToken(env: AdminEnv, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ u: env.username, exp: now + SESSION_TTL_MS })).toString("base64url");
  return `${payload}.${sign(env.secret!, payload)}`;
}

export function verifyToken(env: AdminEnv, token: string | undefined, now = Date.now()) {
  if (!token || !adminConfigured(env)) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = sign(env.secret!, payload);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  try {
    const { u, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return u === env.username && typeof exp === "number" && exp > now;
  } catch {
    return false;
  }
}

/** Pembatas percobaan per kunci (memori proses; dibatasi MAX_KEYS agar tidak OOM). */
export function createLimiter(max = 5, windowMs = 15 * 60 * 1000, maxKeys = 10_000) {
  const hits = new Map<string, { n: number; start: number }>();
  return {
    /** sisa milidetik terblokir, 0 bila boleh mencoba */
    blockedFor(key: string, now = Date.now()) {
      const h = hits.get(key);
      if (!h || now - h.start > windowMs) return 0;
      return h.n >= max ? windowMs - (now - h.start) : 0;
    },
    fail(key: string, now = Date.now()) {
      const h = hits.get(key);
      if (!h || now - h.start > windowMs) {
        if (!h && hits.size >= maxKeys) {
          for (const [k, v] of hits) if (now - v.start > windowMs) hits.delete(k);
          if (hits.size >= maxKeys) hits.delete(hits.keys().next().value!);
        }
        hits.set(key, { n: 1, start: now });
      } else {
        h.n += 1;
      }
    },
    reset(key: string) { hits.delete(key); },
  };
}
