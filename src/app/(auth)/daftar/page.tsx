import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { RegisterCardForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/user-auth";
import { safeNextPath } from "@/lib/user-auth-core";

export const metadata: Metadata = {
  title: "Daftar Akun Peserta",
  description: "Daftar akun gratis antiCPNS tanpa OTP untuk mulai tryout SKD 2026 dan menyimpan progres belajarmu.",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ next?: string }> };

export default function DaftarPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="au-card au-loading">Memuat formulir daftar...</div>}>
      <DaftarGate searchParams={searchParams} />
    </Suspense>
  );
}

async function DaftarGate({ searchParams }: Props) {
  await connection();
  const sp = await searchParams;
  const nextPath = safeNextPath(sp.next, "/home");
  if (await getCurrentUser()) redirect(nextPath);
  return <RegisterCardForm nextPath={nextPath} />;
}
