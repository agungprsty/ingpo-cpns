import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SkdCalculator } from "@/components/skd-calculator";
import { jenisLabel, SKD_KISI_2026, type SkdKisiItem } from "@/lib/cpns";
import { requireUser } from "@/lib/user-auth";

export const metadata: Metadata = {
  title: "Kisi-kisi dan Kalkulator SKD 2026",
  description: "Kisi-kisi resmi 21 sub-materi SKD CPNS 2026 dan kalkulator ambang batas dalam ruang belajar antiCPNS.",
  robots: { index: false, follow: false },
};

function groupKisi(items: readonly SkdKisiItem[]) {
  const groups: { title: string | null; items: SkdKisiItem[] }[] = [];
  for (const item of items) {
    const key = item.kelompok ?? null;
    const prev = groups.at(-1);
    if (prev && prev.title === key) prev.items.push(item);
    else groups.push({ title: key, items: [item] });
  }
  return groups;
}

export default function HomeKisiKisiPage() {
  return (
    <Suspense fallback={<div className="st-card"><div className="st-card-body">Memuat kisi-kisi dan kalkulator...</div></div>}>
      <HomeKisiKisiContent />
    </Suspense>
  );
}

async function HomeKisiKisiContent() {
  await connection();
  const user = await requireUser("/home/kisi-kisi");

  return (
    <div className="st-page">
      <section className="st-section-header" aria-labelledby="kisi-page-title">
        <div>
          <h1 id="kisi-page-title">Kisi-kisi dan Kalkulator SKD 2026</h1>
          <p className="st-breadcrumb">
            Acuan 21 sub-materi KepmenPANRB Nomor 674 Tahun 2026 untuk <b>Formasi {jenisLabel(user.targetJenis)}</b>
          </p>
        </div>
        <div className="st-header-cta">
          <Link className="btn btn-primary" href="/home/tryout">
            Buka paket tryout
          </Link>
        </div>
      </section>

      <section className="st-card" aria-labelledby="home-calc-title">
        <header className="st-card-header">
          <div>
            <h2 id="home-calc-title">Kalkulator nilai tryout</h2>
            <p>Uji skor latihan TWK, TIU, dan TKP terhadap ambang batas resmi 2026.</p>
          </div>
        </header>
        <div className="st-card-body">
          <SkdCalculator initialJenis={user.targetJenis} />
        </div>
      </section>

      <section className="st-card" aria-labelledby="home-kisi-title">
        <header className="st-card-header">
          <div>
            <h2 id="home-kisi-title">Kisi-kisi resmi 21 sub-materi</h2>
            <p>Lampiran I huruf F KepmenPANRB Nomor 674 Tahun 2026.</p>
          </div>
        </header>
        <div className="st-card-body">
          <div className="kisi-grid st-kisi-grid">
            {SKD_KISI_2026.map((sub) => (
              <article className="kisi-card" key={sub.kode}>
                <header className="kisi-head">
                  <div>
                    <span className="kisi-badge">{sub.kode}</span>
                    <h3>{sub.nama}</h3>
                  </div>
                  <p className="kisi-meta num">{sub.soal} soal, ambang {sub.ambangUmum}</p>
                </header>
                <p className="kisi-desc">{sub.ringkas}</p>
                {groupKisi(sub.materi).map((grp) => (
                  <div className="kisi-group" key={grp.title ?? sub.kode}>
                    {grp.title && <h4 className="kisi-group-title">{grp.title}</h4>}
                    <ul className="kisi-list">
                      {grp.items.map((item) => (
                        <li key={item.tag}>
                          <b>{item.nama}</b>
                          <span>{item.ringkas}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </article>
            ))}
          </div>
          <p className="kisi-note">
            Catatan pembaruan 2026: TIU verbal tidak lagi mencantumkan analogi kata dan TIU figural memakai penalaran matriks. Nilai SKD 2024 tetap dapat digunakan bila NIK, jenjang pendidikan, dan ambang batas 2026 terpenuhi.
          </p>
        </div>
      </section>
    </div>
  );
}
