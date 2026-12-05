import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { UserHomeSettings } from "@/components/user-home-settings";
import { requireUser } from "@/lib/user-auth";

export const metadata: Metadata = {
  title: "Profil dan Keamanan Akun",
  description: "Kelola nama tampilan, target formasi SKD, jurusan ijazah, ekspor data, serta keamanan sesi masuk.",
  robots: { index: false, follow: false },
};

export default function HomePengaturanPage() {
  return (
    <Suspense fallback={<div className="st-card"><div className="st-card-body">Memuat pengaturan akun...</div></div>}>
      <HomePengaturanContent />
    </Suspense>
  );
}

async function HomePengaturanContent() {
  await connection();
  const user = await requireUser("/home/pengaturan");

  return (
    <div className="st-page">
      <section className="st-section-header" aria-labelledby="set-page-title">
        <div>
          <h1 id="set-page-title">Profil dan Keamanan Akun</h1>
          <p className="st-breadcrumb">
            Sesuaikan nama tampilan, target formasi, jurusan ijazah, serta kelola data akunmu
          </p>
        </div>
        <div className="st-header-cta">
          <Link className="btn btn-secondary" href="/home">
            Kembali ke beranda
          </Link>
        </div>
      </section>

      <section className="st-card" aria-labelledby="set-form-title">
        <header className="st-card-header">
          <div>
            <h2 id="set-form-title">Pengaturan peserta</h2>
            <p>Perubahan nama dan target formasi langsung diterapkan di header publik dan seluruh ruang belajar.</p>
          </div>
        </header>
        <div className="st-card-body">
          <UserHomeSettings
            email={user.email}
            displayName={user.displayName}
            targetJenis={user.targetJenis}
            jurusan={user.jurusan}
          />
        </div>
      </section>
    </div>
  );
}
