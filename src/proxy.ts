import { NextResponse, type NextRequest } from "next/server";
import { USER_COOKIE } from "@/lib/user-auth-core";

/**
 * Proxy pengarah cepat untuk rute peserta terproteksi (Next.js 16 convention).
 * - Hanya mencocokkan rute peserta (/home/*, /akun/*, /tryout/kerjakan/*, /tryout/hasil/*).
 * - Tidak pernah menyentuh rute /admin/* (autentikasi admin terisolasi dengan cookie `ingpo_admin`).
 * - Verifikasi sesi DB sesungguhnya tetap dilakukan di setiap halaman & action via `requireUser()`.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Jaga tegas agar /admin tidak pernah tersentuh oleh alur auth peserta.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return NextResponse.next();
  }

  const hasSessionCookie = Boolean(request.cookies.get(USER_COOKIE)?.value);
  if (!hasSessionCookie) {
    const loginUrl = new URL("/masuk", request.url);
    const targetPath = pathname === "/akun" ? "/home" : pathname;
    loginUrl.searchParams.set("next", `${targetPath}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/home", "/home/:path*", "/akun", "/akun/:path*", "/tryout/kerjakan/:path*", "/tryout/hasil/:path*"],
};
