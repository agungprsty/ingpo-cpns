import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { MiniRoad } from "@/components/roadmap";
import { HomeSearch } from "@/components/search-forms";
import type { Metadata } from "next";
import { days, PHASES, regStatus, scheduleSummary, SKD_UMUM, tgl, todayWIB } from "@/lib/cpns";
import { getOptions, getStats } from "@/lib/data";
import { formatNumber, SITE_URL } from "@/lib/format";
import { HOME_DESC, HOME_TITLE, ldJson, pageMeta, SITE_NAME } from "@/lib/seo";
import { formasiUrl } from "@/lib/url";

export const metadata: Metadata = pageMeta({ title: { absolute: HOME_TITLE }, description: HOME_DESC, path: "/" });

type Faq = { q: string; a: string; link?: [string, string] };

// Pertanyaan pelamar baru. Jawaban dirakit dari data situs (jadwal, statistik, aturan SKD), bukan teks lepas.
function faqs(stats: { formasi: number; kursi: number; instansi: number }): Faq[] {
  const d = PHASES[0];
  const tahap = new Intl.ListFormat("id", { type: "conjunction" }).format(PHASES.map((ph) => `${ph.name} ${ph.date}`));
  return [
    { q: "Kapan pendaftaran CPNS 2026 dibuka dan ditutup?", a: `Pendaftaran CPNS 2026 dibuka di SSCASN mulai ${tgl(d.start)}. Paling cepat ditutup ${tgl(d.end)} dan bisa diperpanjang sampai ${tgl(d.endMax ?? d.end)}, jadi pantau pengumuman resmi di SSCASN.`, link: ["/jadwal", "Lihat jadwal lengkap"] },
    { q: "Berapa formasi CPNS 2026 yang sudah dibuka?", a: `Saat ini ${formatNumber(stats.formasi)} formasi dengan ${formatNumber(stats.kursi)} kursi dari ${stats.instansi} instansi sudah tampil di SSCASN. Jumlahnya masih bisa bertambah karena instansi mengunggah formasi selama masa pendaftaran.`, link: ["/instansi", "Lihat instansi yang membuka formasi"] },
    { q: "Bagaimana cara mencari formasi CPNS yang sesuai jurusan?", a: "Ketik jurusan persis seperti tertulis di ijazah pada kotak pencarian di atas. Hasilnya bisa disaring lagi dengan umur, instansi, dan jenis formasi. Tiap formasi menampilkan jurusan yang diterima, batas usia, dan gaji.", link: ["/formasi", "Cari formasi"] },
    { q: "Apa saja tahapan seleksi CPNS 2026?", a: `Tahapannya berurutan: ${tahap}.`, link: ["/jadwal", "Lihat persiapan tiap tahap"] },
    { q: "Berapa nilai ambang batas SKD CPNS 2026?", a: `Untuk formasi umum, peserta wajib mencapai TWK ${SKD_UMUM.twk}, TIU ${SKD_UMUM.tiu}, dan TKP ${SKD_UMUM.tkp} sekaligus. Formasi lulusan terbaik, penyandang disabilitas, dan putra/putri Papua memakai ambang batas total yang berbeda.`, link: ["/skd", "Hitung nilai tryout-mu"] },
    { q: "Apakah pendaftaran CPNS 2026 berbayar?", a: "Tidak. Pendaftaran CPNS gratis dan hanya melalui situs resmi sscasn.bkn.go.id. Waspadai pihak yang meminta bayaran atau menjanjikan kelulusan." },
    { q: "Apakah antiCPNS situs resmi BKN?", a: "Bukan. antiCPNS adalah alat bantu gratis yang merangkum data publik SSCASN. Selalu cocokkan informasi di sini dengan SSCASN dan pengumuman resmi instansi sebelum mendaftar.", link: ["/tentang", "Tentang sumber data"] },
  ];
}

export default function Home() {
  return (
    <Suspense fallback={<section className="hero"><div className="wrap"><h1>Cari formasi CPNS 2026 sesuai jurusanmu</h1></div></section>}>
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
  const faq = faqs(stats);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: SITE_NAME, url: SITE_URL, inLanguage: "id-ID", description: HOME_DESC },
      { "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };
  const regOpen = today >= daftar.start && today <= daftar.end;
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap">
          <p className="status reveal">{regStatus(today)}</p>
          <h1 id="hero-title" className="reveal" style={{ ["--i" as string]: 1 }}>Cari formasi CPNS 2026 sesuai jurusanmu</h1>
          <div className="figure reveal" style={{ ["--i" as string]: 2 }}>
            <span className="big num" data-count={stats.kursi}>{formatNumber(stats.kursi)}</span>
            <span className="unit">kursi CPNS sudah tampil di SSCASN</span>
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

      <section className="section faq-sec" aria-labelledby="faq-title">
        <div className="wrap">
          <h2 id="faq-title" className="h reveal">Pertanyaan umum seputar CPNS 2026</h2>
          <div className="faq reveal" style={{ ["--i" as string]: 1 }}>
            {faq.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <div className="faq-a">
                  <p>{f.a}</p>
                  {f.link && <Link className="text-link" href={f.link[0]}>{f.link[1]}</Link>}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
    </>
  );
}
