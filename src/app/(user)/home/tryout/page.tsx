import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { jenisLabel, ruleText, SKD_KISI_2026 } from "@/lib/cpns";
import { requireUser } from "@/lib/user-auth";
import { getUserHomeData } from "@/lib/user-home-data";

export const metadata: Metadata = {
  title: "Paket Tryout SKD 2026",
  description: "Daftar paket latihan dan simulasi CAT SKD CPNS 2026 sesuai KepmenPANRB 674/2026.",
  robots: { index: false, follow: false },
};

const PREVIEW_PACKETS = [
  {
    slug: "diagnostik-skd-2026",
    tag: "Diagnostik cepat",
    title: "Paket Diagnostik SKD 2026",
    meta: "33 soal, 30 menit",
    desc: "Cek cepat seluruh 21 sub-materi resmi KepmenPANRB 674/2026 untuk memetakan topik terlemah sebelum simulasi penuh.",
  },
  {
    slug: "simulasi-skd-01-2026",
    tag: "Simulasi penuh CAT",
    title: "Simulasi SKD CPNS 2026 Paket 1",
    meta: "110 soal, 100 menit",
    desc: "Komposisi resmi 30 TWK, 35 TIU termasuk Penalaran Induktif dan Figural Matriks, serta 45 TKP dalam satu timer bersama.",
  },
];

export default function HomeTryoutPage() {
  return (
    <Suspense fallback={<div className="st-card"><div className="st-card-body">Memuat paket tryout...</div></div>}>
      <HomeTryoutContent />
    </Suspense>
  );
}

async function HomeTryoutContent() {
  await connection();
  const user = await requireUser("/home/tryout");
  const data = await getUserHomeData(user.id);

  return (
    <div className="st-page">
      <section className="st-section-header" aria-labelledby="tryout-title">
        <div>
          <h1 id="tryout-title">Paket Tryout SKD 2026</h1>
          <p className="st-breadcrumb">
            Komposisi resmi 110 soal dalam 100 menit untuk target <b>Formasi {jenisLabel(user.targetJenis)}</b>
          </p>
        </div>
        <div className="st-header-cta">
          <Link className="btn btn-secondary" href="/home/kisi-kisi">
            Pelajari kisi-kisi
          </Link>
        </div>
      </section>

      {data.activeAttempt && (
        <section className="st-card st-active-banner" aria-labelledby="active-title">
          <div className="st-card-body st-active-row">
            <div>
              <span className="uh-badge">Sesi aktif</span>
              <h2 id="active-title">{data.activeAttempt.packageTitle}</h2>
              <p className="uh-card-sub">Kamu masih memiliki sesi pengerjaan yang belum diselesaikan.</p>
            </div>
            <Link className="btn btn-primary" href={`/tryout/kerjakan/${data.activeAttempt.id}`}>
              Lanjutkan pengerjaan
            </Link>
          </div>
        </section>
      )}

      <section className="st-card" aria-labelledby="pkg-list-title">
        <header className="st-card-header">
          <div>
            <h2 id="pkg-list-title">Daftar paket tersedia</h2>
            <p>Pilih diagnostik cepat atau simulasi penuh sesuai waktu belajarmu.</p>
          </div>
          <Link className="text-link" href="/home/riwayat">Riwayat nilai</Link>
        </header>
        <div className="st-card-body">
          {data.packages.length > 0 ? (
            <div className="st-pkg-grid">
              {data.packages.map((pkg) => (
                <article className="st-pkg-item" key={pkg.id}>
                  <div className="uh-pkg-top">
                    <span className="uh-badge">{pkg.kind === "diagnostik" ? "Diagnostik cepat" : "Simulasi penuh"}</span>
                    <span className="uh-pkg-meta num">{pkg.questionCount} soal, {Math.round(pkg.durationSec / 60)} menit</span>
                  </div>
                  <h3>{pkg.title}</h3>
                  <p className="uh-pkg-desc">{pkg.description}</p>
                  <div className="uh-pkg-foot">
                    <Link className="btn btn-primary" href={`/tryout/${pkg.slug}`}>
                      Mulai paket ini
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="st-pkg-grid">
              {PREVIEW_PACKETS.map((p) => (
                <article className="st-pkg-item" key={p.slug}>
                  <div className="uh-pkg-top">
                    <span className="uh-badge">{p.tag}</span>
                    <span className="uh-pkg-meta num">{p.meta}</span>
                  </div>
                  <h3>{p.title}</h3>
                  <p className="uh-pkg-desc">{p.desc}</p>
                  <div className="uh-pkg-foot">
                    <span className="uh-soon-pill">Bank soal sedang dikurasi</span>
                    <Link className="text-link" href="/home/kisi-kisi">Buka kalkulator</Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="st-card" aria-labelledby="aturan-title">
        <header className="st-card-header">
          <div>
            <h2 id="aturan-title">Aturan penilaian CAT SKD 2026</h2>
            <p>Target aktif: {ruleText(user.targetJenis)}</p>
          </div>
          <Link className="text-link" href="/home/pengaturan">Ubah formasi</Link>
        </header>
        <div className="st-card-body">
          <ul className="st-subtest-grid">
            {SKD_KISI_2026.map((s) => (
              <li className="st-subtest-card" key={s.kode}>
                <div className="st-subtest-top">
                  <b>{s.kode}</b>
                  <span className="num">{s.soal} soal</span>
                </div>
                <p className="st-subtest-name">{s.nama}</p>
                <p className="st-subtest-meta num">
                  {s.kode === "TKP" ? "Poin 1 sampai 5, kosong 0" : "Benar 5, salah atau kosong 0"}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
