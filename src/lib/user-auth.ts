import "server-only";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users, userSessions } from "@/db/schema";
import { clientKey } from "./auth";
import { createLimiter } from "./auth-core";
import {
  computeSessionExpiry,
  CONSENT_VERSION,
  DUMMY_PASSWORD_HASH,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  isSessionValid,
  nextSlidingExpiry,
  USER_COOKIE,
  USER_SESSION_TTL_MS,
  validateLoginInput,
  validateRegisterInput,
  verifyPassword,
} from "./user-auth-core";

// Pembatas percobaan terpisah dari limiter admin agar tidak saling mempengaruhi.
const loginIpLimiter = createLimiter(15, 15 * 60 * 1000);
const loginEmailLimiter = createLimiter(8, 15 * 60 * 1000);
const registerIpLimiter = createLimiter(8, 30 * 60 * 1000);

export type CurrentUser = {
  id: string;
  email: string;
  displayName: string;
  jurusan: string | null;
  targetJenis: string;
  targetInstansi: string | null;
  createdAt: Date;
  lastLoginAt: Date;
};

function isSecureCookie() {
  return process.env.NODE_ENV === "production" && (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");
}

async function setSessionCookie(rawToken: string) {
  (await cookies()).set(USER_COOKIE, rawToken, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(USER_SESSION_TTL_MS / 1000),
  });
}

async function clearSessionCookie() {
  (await cookies()).delete({ name: USER_COOKIE, path: "/" });
}

async function createDbSession(userId: string) {
  const rawToken = generateSessionToken();
  const id = hashSessionToken(rawToken);
  const expiresAt = computeSessionExpiry();
  await db.insert(userSessions).values({ id, userId, expiresAt });
  await setSessionCookie(rawToken);
}

/**
 * Baca akun peserta aktif dari cookie `ingpo_sess` + tabel `user_sessions`.
 * Tidak pernah membaca atau menyentuh cookie admin (`ingpo_admin`).
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const raw = (await cookies()).get(USER_COOKIE)?.value;
  if (!raw || raw.length < 20) return null;
  const sessionId = hashSessionToken(raw);
  const [row] = await db
    .select({
      sessionId: userSessions.id,
      sessionCreatedAt: userSessions.createdAt,
      sessionExpiresAt: userSessions.expiresAt,
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      jurusan: users.jurusan,
      targetJenis: users.targetJenis,
      targetInstansi: users.targetInstansi,
      createdAt: users.createdAt,
      lastLoginAt: users.lastLoginAt,
    })
    .from(userSessions)
    .innerJoin(users, eq(userSessions.userId, users.id))
    .where(eq(userSessions.id, sessionId))
    .limit(1);

  if (!row) return null;
  const now = Date.now();
  if (!isSessionValid(row.sessionCreatedAt, row.sessionExpiresAt, now)) {
    await db.delete(userSessions).where(eq(userSessions.id, row.sessionId));
    return null;
  }

  const nextExp = nextSlidingExpiry(row.sessionCreatedAt, row.sessionExpiresAt, now);
  if (nextExp) {
    await db.update(userSessions).set({ expiresAt: nextExp }).where(eq(userSessions.id, row.sessionId));
  }

  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    jurusan: row.jurusan,
    targetJenis: row.targetJenis,
    targetInstansi: row.targetInstansi,
    createdAt: row.createdAt,
    lastLoginAt: row.lastLoginAt,
  };
}

/** Panggil di setiap halaman peserta & server action terproteksi. */
export async function requireUser(nextPath = "/home"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/masuk?next=${encodeURIComponent(nextPath)}`);
  return user;
}

export type AuthActionResult = { ok: true; userId: string } | { ok: false; error: string };

export async function registerUser(input: {
  email: string;
  password: string;
  passwordConfirm: string;
  displayName?: string;
  consent: boolean;
}): Promise<AuthActionResult> {
  const ip = await clientKey();
  const wait = registerIpLimiter.blockedFor(ip);
  if (wait) return { ok: false, error: `Terlalu banyak percobaan daftar. Coba lagi dalam ${Math.ceil(wait / 60000)} menit.` };

  const parsed = validateRegisterInput(input);
  if (!parsed.ok) return parsed;

  registerIpLimiter.fail(ip);
  const { email, password, displayName } = parsed.data;
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) {
    return { ok: false, error: "Email ini sudah terdaftar. Silakan masuk dengan kata sandimu." };
  }

  const passwordHash = await hashPassword(password);
  const [created] = await db
    .insert(users)
    .values({
      email,
      passwordHash,
      displayName,
      consentVersion: CONSENT_VERSION,
    })
    .returning({ id: users.id });

  await createDbSession(created.id);
  return { ok: true, userId: created.id };
}

export async function loginUser(input: { email: string; password: string }): Promise<AuthActionResult> {
  const ip = await clientKey();
  const parsed = validateLoginInput(input);
  if (!parsed.ok) return parsed;

  const { email, password } = parsed.data;
  const wait = loginIpLimiter.blockedFor(ip) || loginEmailLimiter.blockedFor(email);
  if (wait) return { ok: false, error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${Math.ceil(wait / 60000)} menit.` };

  const [user] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  // Tetap jalankan verifikasi scrypt meski email tidak ada agar waktu respons seragam.
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!user || !valid) {
    loginIpLimiter.fail(ip);
    loginEmailLimiter.fail(email);
    return { ok: false, error: "Email atau kata sandi salah." };
  }

  loginIpLimiter.reset(ip);
  loginEmailLimiter.reset(email);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await createDbSession(user.id);
  return { ok: true, userId: user.id };
}

export async function logoutUser(): Promise<void> {
  const raw = (await cookies()).get(USER_COOKIE)?.value;
  if (raw) {
    await db.delete(userSessions).where(eq(userSessions.id, hashSessionToken(raw)));
  }
  await clearSessionCookie();
}

export async function logoutAllUserSessions(userId: string): Promise<void> {
  await db.delete(userSessions).where(eq(userSessions.userId, userId));
  await clearSessionCookie();
}

export async function deleteUserAccount(userId: string): Promise<void> {
  await db.delete(users).where(eq(users.id, userId));
  await clearSessionCookie();
}
