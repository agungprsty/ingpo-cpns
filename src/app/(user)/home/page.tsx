import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { days, evaluateSkd, jenisLabel, PHASES, ruleText, SKD_KISI_2026, SKD_MAX, todayWIB } from "@/lib/cpns";
import { requireUser } from "@/lib/user-auth";
import { formatTanggalID, getUserHomeData } from "@/lib/user-home-data";

export const metadata: Metadata = {
  title: "Beranda Ruang Belajar",
  description: "Ringkasan progres tryout SKD 2026, riwayat pengerjaan, dan capaian ambang batas peserta antiCPNS.",
  robots: { index: false, follow: false },
};

export default function HomeUserPage() {
  return (
    <Suspense fallback={<div className="st-card"><div className="st-card-body">Memuat progres belajar...</div></div>}>
      <HomeUserContent />
    </Suspense>
  );
}

async function HomeUserContent() {
  await connection();
  const user = await requireUser("/home");
  const data = await getUserHomeData(user.id);

  const today = todayWIB();
  const skdPhase = PHASES.find((p) => p.key === "skd")!;
  const daysToSkd = Math.max(0, days(today, skdPhase.start));
  const bestEval = data.bestAttempt
    ? evaluateSkd(user.targetJenis, {
        twk: data.bestAttempt.twk,
        tiu: data.bestAttempt.tiu,
        tkp: data.bestAttempt.tkp,
      })
    : null;

  const subtestProgress = [
    {
      kode: "TWK",
      nama: SKD_KISI_2026[0].nama,
      score: data.bestAttempt?.twk ?? null,
      max: SKD_MAX.twk,
      soal: SKD_KISI_2026[0].soal,
      ambang: SKD_KISI_2026[0].ambangUmum,
    },
    {
      kode: "TIU",
      nama: SKD_KISI_2026[1].nama,
      score: data.bestAttempt?.tiu ?? null,
      max: SKD_MAX.tiu,
      soal: SKD_KISI_2026[1].soal,
      ambang: SKD_KISI_2026[1].ambangUmum,
    },
    {
      kode: "TKP",
      nama: SKD_KISI_2026[2].nama,
      score: data.bestAttempt?.tkp ?? null,
      max: SKD_MAX.tkp,
      soal: SKD_KISI_2026[2].soal,
      ambang: SKD_KISI_2026[2].ambangUmum,
    },
  ];

  return (
    <div className="st-page">
      {/* Header mengambang khas Stisla */}
      <section className="st-section-header" aria-labelledby="st-title">
        <div>
          <h1 id="st-title">Halo, {user.displayName}</h1>
          <p className="st-breadcrumb">
            Progres belajar target <b>Formasi {jenisLabel(user.targetJenis)}</b>
            {user.jurusan ? <> jurusan <b>{user.jurusan}</b></> : null}
          </p>
        </div>
        <div className="st-header-cta">
          {data.activeAttempt ? (
            <Link className="btn btn-primary" href={`/tryout/kerjakan/${data.activeAttempt.id}`}>
              Lanjutkan tryout aktif
            </Link>
          ) : (
            <Link className="btn btn-primary" href="/home/tryout">
              Buka paket tryout
            </Link>
          )}
        </div>
      </section>

      {/* 4 Kartu KPI ringkas (2x2 di mobile, 4 kolom di desktop) */}
      <section className="st-stat-grid" aria-label="Ringkasan progres SKD">
        <article className="st-stat-card">
          <div className="st-stat-icon is-blue" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
          </div>
          <div className="st-stat-wrap">
            <p className="st-stat-lbl">Menuju SKD</p>
            <p className="st-stat-val num">{daysToSkd > 0 ? `${daysToSkd} hari` : "Berlangsung"}</p>
          </div>
        </article>

        <article className="st-stat-card">
          <div className="st-stat-icon is-navy" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
          </div>
          <div className="st-stat-wrap">
            <p className="st-stat-lbl">Tryout selesai</p>
            <p className="st-stat-val num">{data.completedCount}</p>
          </div>
        </article>

        <article className="st-stat-card">
          <div className="st-stat-icon is-teal" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2l3.1 6.3L22 9.3l-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1z" />
            </svg>
          </div>
          <div className="st-stat-wrap">
            <p className="st-stat-lbl">Skor tertinggi</p>
            <p className="st-stat-val num">
              {data.bestAttempt ? (
                <>
                  {data.bestAttempt.total}
                  <small> / 550</small>
                </>
              ) : (
                "Belum ada"
              )}
            </p>
          </div>
        </article>

        <article className="st-stat-card">
          <div className="st-stat-icon is-crimson" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <div className="st-stat-wrap">
            <p className="st-stat-lbl">Status ambang</p>
            <p className={`st-stat-val${bestEval ? (bestEval.pass ? " uh-ok-txt" : " uh-no-txt") : ""}`}>
              {bestEval ? (bestEval.pass ? "Lolos" : "Belum lolos") : "Belum diuji"}
            </p>
          </div>
        </article>
      </section>

      {/* Progres & Riwayat Hasil */}
      <div className="st-grid">
        <div className="st-col-main">
          <section className="st-card" aria-labelledby="prog-title">
            <header className="st-card-header">
              <div>
                <h2 id="prog-title">Progres capaian subtes</h2>
                <p>Acuan {ruleText(user.targetJenis)}</p>
              </div>
              <Link className="text-link" href="/home/pengaturan">Ubah target</Link>
            </header>
            <div className="st-card-body">
              <ul className="st-prog-list">
                {subtestProgress.map((item) => {
                  const pct = item.score === null ? 0 : Math.min(100, Math.round((item.score / item.max) * 100));
                  const thresholdPct = Math.round((item.ambang / item.max) * 100);
                  return (
                    <li className="st-prog-item" key={item.kode}>
                      <div className="st-prog-top">
                        <div>
                          <b>{item.kode}</b>{" "}
                          <span>{item.nama}</span>
                        </div>
                        <p className="st-prog-num num">
                          {item.score === null ? `Target ${item.ambang}` : `${item.score} / ${item.max}`}
                        </p>
                      </div>
                      <div className="st-prog-track" aria-hidden="true">
                        <span className="st-prog-fill" style={{ width: `${pct}%` }} />
                        <span className="st-prog-mark" style={{ left: `${thresholdPct}%` }} />
                      </div>
                      <p className="st-prog-meta num">
                        {item.soal} soal, ambang umum {item.ambang} dari {item.max}
                      </p>
                    </li>
                  );
                })}
              </ul>
              {data.bestAttempt ? (
                <div className="st-prog-foot">
                  <p className="st-prog-note">
                    Menampilkan skor terbaik dari {data.bestAttempt.packageTitle} pada {formatTanggalID(data.bestAttempt.submittedAt)}.
                  </p>
                  <Link className="btn btn-secondary" href={`/tryout/hasil/${data.bestAttempt.id}`}>
                    Lihat hasil terbaik
                  </Link>
                </div>
              ) : (
                <div className="st-prog-foot">
                  <p className="st-prog-note">
                    Grafik progres terisi otomatis setelah kamu menyelesaikan tryout pertama.
                  </p>
                  <Link className="btn btn-secondary" href="/home/kisi-kisi">
                    Hitung di kalkulator
                  </Link>
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className="st-col-side" aria-label="Riwayat dan hasil terbaru">
          <section className="st-card" aria-labelledby="hist-title">
            <header className="st-card-header">
              <div>
                <h2 id="hist-title">Riwayat dan hasil</h2>
                <p>
                  {data.completedCount > 0
                    ? `${data.completedCount} percobaan tercatat`
                    : "Hasil latihan terakhirmu muncul di sini"}
                </p>
              </div>
              {data.completedCount > 0 && (
                <Link className="text-link" href="/home/riwayat">Lihat semua</Link>
              )}
            </header>
            <div className="st-card-body">
              {data.recentAttempts.length > 0 ? (
                <ol className="st-hist-list">
                  {data.recentAttempts.map((a) => {
                    const ev = evaluateSkd(user.targetJenis, { twk: a.twk, tiu: a.tiu, tkp: a.tkp });
                    return (
                      <li className="st-hist-row st-hist-compact" key={a.id}>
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
                            {ev.pass ? "Lolos" : "Belum lolos"}
                          </span>
                          <Link className="btn btn-secondary" href={`/tryout/hasil/${a.id}`}>
                            Hasil
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="st-empty">
                  <h3>Belum ada hasil tryout</h3>
                  <p>
                    Nilai TWK, TIU, TKP, dan status kelulusan ambang batas akan tersimpan di sini begitu sesi pertama selesai.
                  </p>
                  <div className="st-empty-cta">
                    <Link className="btn btn-primary" href="/home/tryout">
                      Pilih paket tryout
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
