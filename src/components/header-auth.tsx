import Link from "next/link";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/user-auth";

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function HeaderAuthFallback() {
  return <Link className="btn btn-secondary nav-akun" href="/masuk">Masuk</Link>;
}

export async function HeaderAuthButton() {
  await connection();
  const user = await getCurrentUser();
  if (!user) return <HeaderAuthFallback />;
  return (
    <Link className="btn btn-secondary nav-akun is-user" href="/home" aria-label={`Ruang belajar ${user.displayName}`}>
      <span className="nav-akun-av" aria-hidden="true">{initialsOf(user.displayName)}</span>
      <span className="nav-akun-nm">{user.displayName}</span>
    </Link>
  );
}

export function MobileAuthFallback() {
  return <Link className="btn btn-primary" href="/masuk">Masuk atau daftar</Link>;
}

export async function MobileAuthButton() {
  await connection();
  const user = await getCurrentUser();
  if (!user) return <MobileAuthFallback />;
  return <Link className="btn btn-primary" href="/home">Ruang belajar {user.displayName}</Link>;
}
