import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { evaluateSkd, jenisLabel, ruleText } from "@/lib/cpns";
import { requireUser } from "@/lib/user-auth";
import { formatTanggalID, getUserHomeData } from "@/lib/user-home-data";

export const metadata: Metadata = {
  title: "Riwayat dan Hasil Tryout",
  description: "Daftar lengkap riwayat pengerjaan, skor subtes TWK TIU TKP, dan status ambang batas peserta antiCPNS.",
  robots: { index: false, follow: false },
};

export default function HomeRiwayatPage() {
  return (
    <Suspense fallback={<div className="st-card"><div className="st-card-body">Memuat riwayat tryout...</div></div>}>
      <HomeRiwayatContent />
    </Suspense>
  );
}

async function HomeRiwayatContent() {
  await connection();
  const user = await requireUser("/home/riwayat");
  const data = await getUserHomeData(user.id);

  const passCount = data.allAttempts.filter(
    (a) => evaluateSkd(user.targetJenis, { twk: a.twk, tiu: a.tiu, tkp: a.tkp }).pass,
  ).length;

  return (
    <div className="st-page">
      <section className="st-section-header" aria-labelledby="riwayat-title">
        <div>
          <h1 id="riwayat-title">Riwayat dan Hasil Tryout</h1>
          <p className="st-breadcrumb">
            Evaluasi ambang batas untuk <b>Formasi {jenisLabel(user.targetJenis)}</b>
          </p>
        </div>
        <div className="st-header-cta">
          <Link className="btn btn-primary" href="/home/tryout">
            Buka paket tryout
          </Link>
        </div>
      </section>

      {data.allAttempts.length > 0 && (
        <section className="st-mini-stats" aria-label="Ringkasan riwayat">
          <article className="st-mini-card">
            <p className="st-stat-lbl">Total selesai</p>
            <p className="st-stat-val num">{data.completedCount}</p>
          </article>
          <article className="st-mini-card">
            <p className="st-stat-lbl">Lolos ambang</p>
            <p className="st-stat-val num">{passCount}</p>
          </article>
          <article className="st-mini-card">
            <p className="st-stat-lbl">Skor tertinggi</p>
            <p className="st-stat-val num">{data.bestAttempt?.total ?? 0}<small> / 550</small></p>
          </article>
        </section>
      )}

      <section className="st-card" aria-labelledby="list-title">
        <header className="st-card-header">
          <div>
            <h2 id="list-title">Catatan percobaan</h2>
            <p>Acuan kelulusan: {ruleText(user.targetJenis)}</p>
          </div>
          <Link className="text-link" href="/home/pengaturan">Ubah target</Link>
        </header>
        <div className="st-card-body">
          {data.allAttempts.length > 0 ? (
            <ol className="st-hist-list">
              {data.allAttempts.map((a) => {
                const ev = evaluateSkd(user.targetJenis, { twk: a.twk, tiu: a.tiu, tkp: a.tkp });
                return (
                  <li className="st-hist-row" key={a.id}>
                    <div className="uh-hist-main">
                      <h3>{a.packageTitle}</h3>
                      <p className="uh-hist-meta">
                        Percobaan ke-{a.attemptNo} pada {formatTanggalID(a.submittedAt)}
                      </p>
                      <div className="uh-scores num">
                        <span>TWK <b>{a.twk}</b></span>
                        <span>TIU <b>{a.tiu}</b></span>
                        <span>TKP <b>{a.tkp}</b></span>
                        <span>Total <b>{a.total}</b></span>
                      </div>
                    </div>
                    <div className="uh-hist-side">
                      <span className={`uh-pass-pill ${ev.pass ? "is-ok" : "is-no"}`}>
                        {ev.pass ? "Lolos ambang" : "Belum lolos"}
                      </span>
                      <Link className="btn btn-secondary" href={`/tryout/hasil/${a.id}`}>
                        Lihat pembahasan
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="st-empty">
              <h3>Belum ada riwayat pengerjaan</h3>
              <p>
                Selesaikan satu paket tryout untuk mencatat skor TWK, TIU, TKP, dan analisis topik terlemah di halaman ini.
              </p>
              <div className="st-empty-cta">
                <Link className="btn btn-primary" href="/home/tryout">
                  Pilih paket tryout
                </Link>
                <Link className="btn btn-secondary" href="/home/kisi-kisi">
                  Hitung skor manual
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
