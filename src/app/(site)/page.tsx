import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { MiniRoad } from "@/components/roadmap";
import { HomeSearch } from "@/components/search-forms";
import { days, NATIONAL_KURSI, PHASES, regStatus, scheduleSummary, todayWIB } from "@/lib/cpns";
import { getOptions, getStats } from "@/lib/data";
import { formatNumber, formatSnapshot, pct } from "@/lib/format";
import { formasiUrl } from "@/lib/url";

export default function Home() {
  return (
    <Suspense fallback={<section className="hero"><div className="wrap"><h1>Formasi CPNS 2026 yang cocok dengan ijazahmu</h1></div></section>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  await connection(); // data DB & tanggal hari ini dibaca saat request, bukan saat build
  const today = todayWIB();
  const [stats, opts] = await Promise.all([getStats(), getOptions()]);
  const pendOpts = opts.pendidikan.map((o) => ({ value: o.value, label: o.value, meta: `${formatNumber(o.kursi)} kursi` }));
  const daftar = PHASES[0];
  const regOpen = today >= daftar.start && today <= daftar.end;
  const p = (stats.kursi / NATIONAL_KURSI) * 100;
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap">
          <p className="status reveal">{regStatus(today)}</p>
          <h1 id="hero-title" className="reveal" style={{ ["--i" as string]: 1 }}>Formasi CPNS 2026 yang cocok dengan ijazahmu</h1>
          <div className="figure reveal" style={{ ["--i" as string]: 2 }}>
            <span className="big num" data-count={stats.kursi}>{formatNumber(stats.kursi)}</span>
            <span className="unit">kursi CPNS sudah tampil di SSCASN</span>
            <div className="progress-wrap">
              <div className="bar" aria-hidden="true"><span style={{ ["--p" as string]: `${Math.max(p, 1)}%` }} /></div>
              <p className="progress-text">
                <span><b>{formatNumber(stats.formasi)}</b> formasi dari <b>{stats.instansi}</b> instansi</span>
                <span className="muted">{pct(stats.kursi, NATIONAL_KURSI)} dari {formatNumber(NATIONAL_KURSI)} kursi CPNS nasional</span>
              </p>
              {stats.updatedAt && <p className="source">Data SSCASN diambil {formatSnapshot(stats.updatedAt)}</p>}
            </div>
          </div>
          <HomeSearch pendidikan={pendOpts} />
          <div className="quick reveal" style={{ ["--i" as string]: 4 }}>
            <p id="quick-lbl">Jurusan dengan kursi terbanyak saat ini</p>
            <ul aria-labelledby="quick-lbl">
              {opts.pendidikan.slice(0, 6).map((o) => (
                <li key={o.value}><Link className="chip" href={formasiUrl({ pendidikan: o.value })}>{o.value}<small>{formatNumber(o.kursi)} kursi</small></Link></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="home-band on-panel" aria-labelledby="band-title">
        <div className="wrap band-grid">
          <div className="reveal">
            <h2 id="band-title" className="h">Jadwal saat ini</h2>
            <p className="band-big num">{regOpen ? `${days(today, daftar.end)} hari` : "Jadwal"}</p>
            <p className="band-label">{regOpen ? "tersisa sampai pendaftaran paling cepat ditutup pada 15 Des 2026. Bisa juga 21 Des, jadi cek SSCASN." : scheduleSummary(today)}</p>
          </div>
          <div className="reveal" style={{ ["--i" as string]: 1 }}>
            <MiniRoad today={today} />
            <Link className="text-link" href="/jadwal">Lihat jadwal lengkap dan persiapannya</Link>
          </div>
        </div>
      </section>

      <div className="home-split">
        <section className="alt" aria-labelledby="skd-title">
          <h2 id="skd-title" className="h reveal">Ambang batas SKD 2026</h2>
          <p className="h-sub reveal">Formasi umum wajib memenuhi ketiga nilai ini sekaligus sebelum peringkat dihitung.</p>
          <dl className="skd-nums reveal" style={{ ["--i" as string]: 1 }}>
            <div><dt>TWK, dari 150</dt><dd className="num">65</dd></div>
            <div><dt>TIU, dari 175</dt><dd className="num">80</dd></div>
            <div><dt>TKP, dari 225</dt><dd className="num">166</dd></div>
          </dl>
          <div className="cta-row"><Link className="btn btn-primary" href="/skd">Cek nilai tryout-mu</Link></div>
        </section>
        <section aria-labelledby="ins-title">
          <h2 id="ins-title" className="h reveal">Instansi dengan kursi terbanyak</h2>
          <p className="h-sub reveal">Pilih instansi untuk melihat semua formasinya.</p>
          <ol className="top-list reveal" style={{ ["--i" as string]: 1 }}>
            {opts.instansi.slice(0, 3).map((o, i) => (
              <li key={o.value}><Link href={formasiUrl({ instansi: o.value })}><span className="rk">{i + 1}</span><span className="nm">{o.value}</span><span className="num">{formatNumber(o.kursi)}</span></Link></li>
            ))}
          </ol>
          <Link className="text-link" href="/instansi">Bandingkan semua instansi</Link>
        </section>
      </div>
    </>
  );
}
