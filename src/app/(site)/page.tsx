import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CompeteBoard } from "@/components/compete-board";
import { MiniRoad } from "@/components/roadmap";
import { HomeSearch } from "@/components/search-forms";
import { ShareButton } from "@/components/share-button";
import type { Metadata } from "next";
import { days, PHASES, regStatus, scheduleSummary, SKD_UMUM, tgl, todayWIB } from "@/lib/cpns";
import { getInstansiCompetition, getOptions, getStats } from "@/lib/data";
import { formatNumber, formatSnapshot, SITE_URL } from "@/lib/format";
import { formatPct1, formatRatio, topPersaingan } from "@/lib/pelamar";
import { HOME_DESC, HOME_TITLE, ldJson, ORG_ID, organizationLd, pageMeta, SITE_NAME, WEBSITE_ID } from "@/lib/seo";
import { formasiUrl } from "@/lib/url";

export const metadata: Metadata = pageMeta({ title: { absolute: HOME_TITLE }, description: HOME_DESC, path: "/" });

type Faq = { q: string; a: string; link?: [string, string] };

// Pertanyaan pelamar baru. Jawaban dirakit dari data situs (jadwal, statistik, aturan SKD), bukan teks lepas.
function faqs(stats: { formasi: number; kursi: number; instansi: number }): Faq[] {
  const d = PHASES[0];
  const tahap = new Intl.ListFormat("id", { type: "conjunction" }).format(PHASES.map((ph) => `${ph.name} ${ph.date}`));
  return [
    { q: "Kapan pendaftaran CPNS 2026 dibuka dan ditutup?", a: `Pendaftaran CPNS 2026 dibuka di SSCASN mulai ${tgl(d.start)}. Paling cepat ditutup ${tgl(d.end)} dan bisa diperpanjang sampai ${tgl(d.endMax ?? d.end)}, jadi pantau pengumuman resmi di SSCASN.`, link: ["/jadwal", "Lihat jadwal lengkap"] },
    { q: "Berapa formasi CPNS 2026 yang sudah dibuka?", a: `Saat ini ${formatNumber(stats.formasi)} formasi dengan ${formatNumber(stats.kursi)} kursi dari ${stats.instansi} instansi sudah tampil di SSCASN. Data formasi diperbarui berkala dari SSCASN.`, link: ["/instansi", "Lihat daftar instansi"] },
    { q: "Apa bedanya jumlah pelamar dan submit pada data BKN?", a: "Pelamar adalah akun yang sudah memilih formasi di SSCASN, sedangkan submit adalah pelamar yang sudah menyelesaikan unggah berkas dan mengakhiri pendaftaran. Rasio persaingan di situs ini membandingkan jumlah pelamar dengan kursi aktif tiap instansi.", link: ["/instansi?urut=ketat", "Lihat persaingan semua instansi"] },
    { q: "Bagaimana cara mencari formasi CPNS yang sesuai jurusan?", a: "Ketik jurusan persis seperti tertulis di ijazah pada kotak pencarian di atas. Hasilnya bisa disaring lagi dengan umur, instansi, dan jenis formasi. Tiap formasi menampilkan jurusan yang diterima, batas usia, dan gaji.", link: ["/formasi", "Cari formasi"] },
    { q: "Apa saja tahapan seleksi CPNS 2026?", a: `Tahapannya berurutan: ${tahap}.`, link: ["/jadwal", "Lihat persiapan tiap tahap"] },
    { q: "Berapa nilai ambang batas SKD CPNS 2026?", a: `Untuk formasi umum, peserta wajib mencapai TWK ${SKD_UMUM.twk}, TIU ${SKD_UMUM.tiu}, dan TKP ${SKD_UMUM.tkp} sekaligus. Formasi lulusan terbaik, penyandang disabilitas, dan putra/putri Papua memakai ambang batas total yang berbeda.`, link: ["/skd", "Hitung nilai tryout-mu"] },
    { q: "Apakah pendaftaran CPNS 2026 berbayar?", a: "Tidak. Pendaftaran CPNS gratis dan hanya melalui situs resmi sscasn.bkn.go.id. Waspadai pihak yang meminta bayaran atau menjanjikan kelulusan." },
    { q: "Apakah antiCPNS situs resmi BKN?", a: "Bukan. antiCPNS adalah alat bantu gratis yang merangkum data publik SSCASN dan rilis resmi BKN. Selalu cocokkan informasi di sini dengan SSCASN dan pengumuman resmi instansi sebelum mendaftar.", link: ["/tentang", "Tentang sumber data"] },
  ];
}

export default function Home() {
  return (
    <Suspense fallback={<section className="hero hero-fallback"><div className="wrap"><h1>Cari formasi CPNS 2026 sesuai jurusanmu</h1></div></section>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  await connection(); // data DB & tanggal hari ini dibaca saat request, bukan saat build
  const today = todayWIB();
  const [stats, opts, comp] = await Promise.all([getStats(), getOptions(), getInstansiCompetition()]);
  const pendOpts = opts.pendidikan.map((o) => ({ value: o.value, label: o.value, meta: `${formatNumber(o.kursi)} kursi` }));
  const daftar = PHASES[0];
  const faq = faqs(stats);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      organizationLd(),
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: "id-ID",
        description: HOME_DESC,
        publisher: { "@id": ORG_ID },
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/formasi?pendidikan={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Dataset",
        name: "Data Formasi dan Pelamar CPNS 2026 Indonesia",
        description: `Ringkasan ${formatNumber(stats.formasi)} formasi dan ${formatNumber(stats.kursi)} kursi CPNS 2026 dari ${stats.instansi} instansi SSCASN beserta data pelamar dan submit resmi BKN.`,
        url: SITE_URL,
        inLanguage: "id-ID",
        isAccessibleForFree: true,
        temporalCoverage: "2026-11-27/2027-04-20",
        spatialCoverage: { "@type": "Place", name: "Indonesia" },
        creator: { "@id": ORG_ID },
        ...(stats.updatedAt ? { dateModified: stats.updatedAt.toISOString() } : {}),
        variableMeasured: ["Jumlah formasi", "Kuota kursi", "Jumlah pelamar BKN", "Jumlah submit BKN", "Rasio persaingan"],
      },
      {
        "@type": "FAQPage",
        inLanguage: "id-ID",
        mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };

  const { ketat, longgar } = topPersaingan(comp.items, 5);
  const topInstansi = comp.items.slice(0, 5);
  const regOpen = today >= daftar.start && today <= daftar.end;
  const hasPelamar = comp.totals.pelamar > 0;

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap">
          <p className="status reveal">{regStatus(today)}</p>
          <h1 id="hero-title" className="reveal" style={{ ["--i" as string]: 1 }}>Cari formasi CPNS 2026 sesuai jurusanmu</h1>
          <div className="figure reveal" style={{ ["--i" as string]: 2 }}>
            <span className="big num" data-count={stats.kursi}>{formatNumber(stats.kursi)}</span>
            <span className="unit">kursi CPNS dari {stats.instansi} instansi di SSCASN</span>
            {stats.updatedAt && <span className="unit-meta">Data formasi diperbarui {formatSnapshot(stats.updatedAt)}</span>}
          </div>
          <div className="hero-card">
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

          {hasPelamar && (
            <div className="pelamar-card reveal" style={{ ["--i" as string]: 5 }} aria-label="Ringkasan pelamar CPNS nasional">
              <div className="pelamar-strip-head">
                <p className="pelamar-strip-title">Perkembangan pelamar CPNS nasional</p>
                {comp.asOfLabel && <p className="source">Data BKN hingga {comp.asOfLabel}</p>}
              </div>
              <dl className="pelamar-strip-grid">
                <div>
                  <dt>Pelamar memilih formasi</dt>
                  <dd className="num" data-count={comp.totals.pelamar}>{formatNumber(comp.totals.pelamar)}</dd>
                </div>
                <div>
                  <dt>Sudah submit, {formatPct1(comp.totals.submit, comp.totals.pelamar)} dari pelamar</dt>
                  <dd className="num" data-count={comp.totals.submit}>{formatNumber(comp.totals.submit)}</dd>
                </div>
                <div>
                  <dt>Rata-rata pelamar per kursi</dt>
                  <dd className="num">{formatRatio(comp.totals.ratio)}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </section>

      <section className="section alt compete-sec" aria-labelledby="compete-title">
        <div className="wrap">
          <div className="sec-head reveal">
            <h2 id="compete-title">Peta persaingan per instansi</h2>
            <p>Pelamar terbanyak belum tentu paling ketat. Lihat berapa orang yang memperebutkan 1 kursi di tiap instansi.</p>
          </div>
          {hasPelamar && ketat.length > 0 ? (
            <>
              <CompeteBoard
                ketat={ketat.map((o) => ({ nama: o.nama, pelamar: o.pelamar, kursi: o.kursi, submit: o.submit, ratio: o.ratio }))}
                longgar={longgar.map((o) => ({ nama: o.nama, pelamar: o.pelamar, kursi: o.kursi, submit: o.submit, ratio: o.ratio }))}
              />
              <div className="compete-foot reveal">
                <div className="cta-row">
                  <Link className="btn btn-primary" href="/bantu-pilih">Bingung? Coba Bantu Pilih</Link>
                  <Link className="btn btn-secondary" href="/instansi?urut=ketat">Lihat persaingan {comp.items.length} instansi</Link>
                  <ShareButton
                    title={HOME_TITLE}
                    text={`Cek formasi, Bantu Pilih, dan peta persaingan CPNS 2026: ${formatNumber(comp.totals.pelamar)} pelamar untuk ${formatNumber(stats.kursi)} kursi di ${stats.instansi} instansi.`}
                    url="/"
                    label="Bagikan data persaingan"
                  />
                </div>
                <p className="source">
                  Pelamar adalah jumlah akun yang memilih formasi, sedangkan submit adalah pelamar yang sudah menyelesaikan pendaftaran.
                  {comp.asOfLabel ? ` Sumber: rilis BKN hingga ${comp.asOfLabel} dan data formasi SSCASN.` : " Sumber: rilis BKN dan data formasi SSCASN."}
                </p>
              </div>
            </>
          ) : (
            <div className="state">
              <h3>Data pelamar BKN belum tersedia</h3>
              <p>Rilis jumlah pelamar per instansi dari BKN belum dimuat. Kamu tetap bisa membandingkan kuota kursi seluruh instansi.</p>
              <Link className="btn btn-secondary" href="/instansi">Lihat daftar instansi</Link>
            </div>
          )}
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
            <div>
              <dt>TWK, dari 150</dt>
              <dd className="num" data-count={SKD_UMUM.twk}>{SKD_UMUM.twk}</dd>
              <span className="skd-bar" aria-hidden="true"><i style={{ ["--w" as string]: `${(SKD_UMUM.twk / 150) * 100}%` }} /></span>
            </div>
            <div>
              <dt>TIU, dari 175</dt>
              <dd className="num" data-count={SKD_UMUM.tiu}>{SKD_UMUM.tiu}</dd>
              <span className="skd-bar" aria-hidden="true"><i style={{ ["--w" as string]: `${(SKD_UMUM.tiu / 175) * 100}%` }} /></span>
            </div>
            <div>
              <dt>TKP, dari 225</dt>
              <dd className="num" data-count={SKD_UMUM.tkp}>{SKD_UMUM.tkp}</dd>
              <span className="skd-bar" aria-hidden="true"><i style={{ ["--w" as string]: `${(SKD_UMUM.tkp / 225) * 100}%` }} /></span>
            </div>
          </dl>
          <div className="cta-row"><Link className="btn btn-primary" href="/skd">Cek nilai tryout-mu</Link></div>
        </section>
        <section aria-labelledby="ins-title">
          <h2 id="ins-title" className="h reveal">Instansi dengan kursi terbanyak</h2>
          <p className="h-sub reveal">Lima instansi pembuka kuota terbesar saat ini. Pilih untuk melihat seluruh formasinya.</p>
          <ol className="top-list reveal" style={{ ["--i" as string]: 1 }}>
            {topInstansi.map((o, i) => (
              <li key={o.nama}>
                <Link href={formasiUrl({ instansi: o.nama })}>
                  <span className="rk">{i + 1}</span>
                  <span className="nm-wrap">
                    <span className="nm">{o.nama}</span>
                    <span className="top-sub">
                      {formatNumber(o.formasi)} formasi{o.pelamar !== null && o.ratio !== null ? `, ${formatNumber(o.pelamar)} pelamar, rasio ${formatRatio(o.ratio)}` : ""}
                    </span>
                  </span>
                  <span className="num">{formatNumber(o.kursi)}</span>
                </Link>
              </li>
            ))}
          </ol>
          <div className="cta-row"><Link className="btn btn-secondary" href="/instansi">Bandingkan semua instansi</Link></div>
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
