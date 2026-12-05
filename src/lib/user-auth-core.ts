// Inti autentikasi akun peserta (tanpa dependensi Next/DB, bisa dites dengan node --test).
// Terpisah total dari autentikasi admin (ingpo_admin, path /admin) di src/lib/auth-core.ts.
import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

function scryptAsync(password: string, salt: Buffer, keylen: number, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, options, (err, derived) => (err ? reject(err) : resolve(derived)));
  });
}

export const USER_COOKIE = "ingpo_sess";
export const USER_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 hari sliding
export const USER_SESSION_RENEW_MS = 15 * 24 * 60 * 60 * 1000; // perpanjang bila sisa < 15 hari
export const USER_SESSION_MAX_MS = 180 * 24 * 60 * 60 * 1000; // batas absolut 180 hari
export const CONSENT_VERSION = "2026-12-05";

const SCRYPT_N = 32_768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;
const SCRYPT_MAXMEM = 64 * 1024 * 1024;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function cleanDisplayName(raw: string, email: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ").slice(0, 60);
  if (cleaned.length >= 2) return cleaned;
  const prefix = email.split("@")[0]?.replace(/[._-]+/g, " ").trim() ?? "";
  return prefix.length >= 2 ? prefix.slice(0, 40) : "Peserta antiCPNS";
}

export type AuthValidation<T> = { ok: true; data: T } | { ok: false; error: string };

export function validateRegisterInput(input: {
  email: string;
  password: string;
  passwordConfirm: string;
  displayName?: string;
  consent: boolean;
}): AuthValidation<{ email: string; password: string; displayName: string }> {
  const email = normalizeEmail(input.email ?? "");
  if (!email || email.length > 160 || !EMAIL_RE.test(email)) {
    return { ok: false, error: "Masukkan alamat email yang valid." };
  }
  const password = input.password ?? "";
  if (password.length < 8) {
    return { ok: false, error: "Kata sandi minimal 8 karakter." };
  }
  if (password.length > 128) {
    return { ok: false, error: "Kata sandi maksimal 128 karakter." };
  }
  if (password !== (input.passwordConfirm ?? "")) {
    return { ok: false, error: "Konfirmasi kata sandi tidak sama." };
  }
  if (!input.consent) {
    return { ok: false, error: "Centang persetujuan kebijakan privasi dan usia terlebih dahulu." };
  }
  const displayName = cleanDisplayName(input.displayName ?? "", email);
  return { ok: true, data: { email, password, displayName } };
}

export function validateLoginInput(input: {
  email: string;
  password: string;
}): AuthValidation<{ email: string; password: string }> {
  const email = normalizeEmail(input.email ?? "");
  const password = input.password ?? "";
  if (!email || !EMAIL_RE.test(email) || !password || password.length > 128) {
    return { ok: false, error: "Email atau kata sandi salah." };
  }
  return { ok: true, data: { email, password } };
}

/** Hash kata sandi format: scrypt$N$r$p$saltHex$hashHex. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = (await scryptAsync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAXMEM,
  })) as Buffer;
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p) || N < 1024 || N > 131_072) return false;
  let salt: Buffer;
  let expected: Buffer;
  try {
    salt = Buffer.from(parts[4], "hex");
    expected = Buffer.from(parts[5], "hex");
  } catch {
    return false;
  }
  if (salt.length < 8 || expected.length < 32) return false;
  const derived = (await scryptAsync(password, salt, expected.length, {
    N,
    r,
    p,
    maxmem: SCRYPT_MAXMEM,
  })) as Buffer;
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

/** Hash dummy agar waktu respons login saat email tidak terdaftar tetap seragam. */
export const DUMMY_PASSWORD_HASH =
  "scrypt$32768$8$1$00112233445566778899aabbccddeeff$" + "00".repeat(64);

export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function computeSessionExpiry(now = Date.now()): Date {
  return new Date(now + USER_SESSION_TTL_MS);
}

export function isSessionValid(createdAt: Date, expiresAt: Date, now = Date.now()): boolean {
  return now < expiresAt.getTime() && now < createdAt.getTime() + USER_SESSION_MAX_MS;
}

export function nextSlidingExpiry(createdAt: Date, expiresAt: Date, now = Date.now()): Date | null {
  if (!isSessionValid(createdAt, expiresAt, now)) return null;
  if (expiresAt.getTime() - now >= USER_SESSION_RENEW_MS) return null;
  const maxAt = createdAt.getTime() + USER_SESSION_MAX_MS;
  return new Date(Math.min(now + USER_SESSION_TTL_MS, maxAt));
}

/**
 * Validasi parameter ?next= agar hanya mengarah ke path internal peserta.
 * Menolak URL eksternal, protocol-relative (//), rute /admin, dan loop ke /masuk atau /daftar.
 */
export function safeNextPath(raw: string | null | undefined, fallback = "/home"): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) return fallback;
  const lower = trimmed.toLowerCase();
  if (lower === "/admin" || lower.startsWith("/admin/")) return fallback;
  if (lower === "/masuk" || lower.startsWith("/masuk?") || lower === "/daftar" || lower.startsWith("/daftar?")) {
    return fallback;
  }
  return trimmed;
}
