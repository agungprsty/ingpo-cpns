import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminConfigured, checkCredentials, createLimiter, createToken, SESSION_TTL_MS, verifyToken } from "./auth-core";

export const COOKIE = "ingpo_admin";
const env = () => ({ username: process.env.ADMIN_USERNAME, password: process.env.ADMIN_PASSWORD, secret: process.env.ADMIN_SESSION_SECRET });
const limiter = createLimiter();
const globalLimiter = createLimiter(25, 15 * 60 * 1000, 1);

export const isAdminConfigured = () => adminConfigured(env());

export async function isAdmin() {
  return verifyToken(env(), (await cookies()).get(COOKIE)?.value);
}

/** Panggil di setiap halaman & server action admin. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

/** IP klien untuk pembatas percobaan (login admin, formulir publik). */
export async function clientKey() {
  // Caddy menimpa X-Forwarded-For dengan IP klien asli (tidak meneruskan nilai dari klien).
  return (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
}

export type LoginResult = { error: string } | { ok: true };

export async function login(username: string, password: string): Promise<LoginResult> {
  if (!isAdminConfigured()) return { error: "Admin belum dikonfigurasi. Isi ADMIN_USERNAME, ADMIN_PASSWORD, dan ADMIN_SESSION_SECRET minimal 32 karakter di env." };
  const key = await clientKey();
  const wait = limiter.blockedFor(key) || globalLimiter.blockedFor("all");
  if (wait) return { error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${Math.ceil(wait / 60000)} menit.` };
  if (!checkCredentials(env(), username, password)) {
    limiter.fail(key);
    globalLimiter.fail("all");
    return { error: "Username atau kata sandi salah." };
  }
  limiter.reset(key);
  globalLimiter.reset("all");
  (await cookies()).set(COOKIE, createToken(env()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://"),
    sameSite: "lax",
    path: "/admin",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return { ok: true };
}

export async function logout() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}
