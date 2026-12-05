import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoginCardForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/user-auth";
import { safeNextPath } from "@/lib/user-auth-core";

export const metadata: Metadata = {
  title: "Masuk Akun Peserta",
  description: "Masuk ke ruang belajar antiCPNS untuk mengerjakan tryout SKD 2026 dan melihat riwayat skor.",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ next?: string }> };

export default function MasukPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="au-card au-loading">Memuat halaman masuk...</div>}>
      <MasukGate searchParams={searchParams} />
    </Suspense>
  );
}

async function MasukGate({ searchParams }: Props) {
  await connection();
  const sp = await searchParams;
  const nextPath = safeNextPath(sp.next, "/home");
  if (await getCurrentUser()) redirect(nextPath);
  return <LoginCardForm nextPath={nextPath} />;
}
