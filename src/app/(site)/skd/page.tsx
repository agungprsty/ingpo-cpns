import type { Metadata } from "next";
import { breadcrumbLd, ldJson, ORG_ID, pageMeta } from "@/lib/seo";
import { SKD_KISI_2026, SKD_UMUM, type SkdKisiItem } from "@/lib/cpns";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SkdCalculator } from "@/components/skd-calculator";
import { getOptions } from "@/lib/data";
import { formatNumber, SITE_URL } from "@/lib/format";
import { formasiUrl } from "@/lib/url";

const U = SKD_UMUM;
export const metadata: Metadata = pageMeta({
  title: "Ambang batas, kisi-kisi resmi, dan kalkulator SKD CPNS 2026",
  description: `Kisi-kisi resmi 21 sub-materi dan ambang batas SKD CPNS 2026 formasi umum: TWK ${U.twk}, TIU ${U.tiu}, TKP ${U.tkp} menurut KepmenPANRB 674/2026, lengkap dengan kalkulator nilai tryout.`,
  path: "/skd",
});

const RULES = [
  ["UMUM", "Umum", "TWK minimal 65, TIU minimal 80, dan TKP minimal 166"],
  ["LULUSAN TERBAIK", "Lulusan terbaik atau cumlaude", "Total minimal 311 dan TIU minimal 85"],
  ["DIASPORA", "Diaspora", "Total minimal 311 dan TIU minimal 85"],
  ["PENYANDANG DISABILITAS", "Penyandang disabilitas", "Total minimal 286 dan TIU minimal 60"],
  ["PUTRA/PUTRI PAPUA", "Putra/putri Papua", "Total minimal 286 dan TIU minimal 60"],
];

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

const SKD_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Kalkulator Nilai SKD CPNS 2026",
      description: `Kalkulator gratis untuk menghitung kelulusan nilai tryout TWK, TIU, dan TKP terhadap ambang batas SKD CPNS 2026 menurut KepmenPANRB Nomor 674 Tahun 2026.`,
      url: `${SITE_URL}/skd`,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      inLanguage: "id-ID",
      isAccessibleForFree: true,
      publisher: { "@id": ORG_ID },
      offers: { "@type": "Offer", price: "0", priceCurrency: "IDR" },
    },
    breadcrumbLd([["Beranda", "/"], ["SKD CPNS 2026", "/skd"]]),
  ],
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(SKD_LD) }} />
      <section className="page-head">
        <div className="wrap">
          <h1>SKD CPNS 2026</h1>
          <p className="lede-sm">Hitung skor tryout-mu terhadap ambang batas resmi KepmenPANRB Nomor 674 Tahun 2026 dan pelajari kisi-kisi resmi 21 sub-materi CAT SKD.</p>
        </div>
      </section>
      <section className="section alt" aria-labelledby="calc-title">
        <div className="wrap">
          <h2 className="h" id="calc-title">Kalkulator nilai tryout</h2>
          <p className="h-sub">Masukkan nilai tryout-mu untuk melihat apakah sudah melewati ambang batas sesuai jenis formasi.</p>
          <SkdCalculator />
        </div>
      </section>
      <section className="skd on-panel" aria-labelledby="fmt-title">
        <div className="wrap">
          <h2 className="h reveal" id="fmt-title">Format ujian</h2>
          <dl className="format-grid reveal" style={{ ["--i" as string]: 1 }}>
            <div><dt>soal</dt><dd className="num">110</dd></div>
            <div><dt>menit, atau 130 menit bagi peserta tunanetra</dt><dd className="num">100</dd></div>
            <div><dt>nilai maksimal</dt><dd className="num">550</dd></div>
            <div><dt>subtes: TWK, TIU, dan TKP</dt><dd className="num">3</dd></div>
          </dl>
          <div className="table-scroll" style={{ marginTop: 28 }}>
            <table className="rules-table">
              <caption className="h-sub" style={{ textAlign: "left", marginBottom: 8 }}>Komposisi soal dan cara penilaian</caption>
              <thead><tr><th scope="col">Subtes</th><th scope="col">Soal</th><th scope="col">Penilaian</th><th scope="col">Nilai maksimal</th></tr></thead>
              <tbody>
                <tr><td><b>TWK</b><span className="cell-sub">Tes Wawasan Kebangsaan</span></td><td data-label="Soal">30</td><td data-label="Penilaian">Benar 5, salah atau kosong 0</td><td data-label="Nilai maksimal">150</td></tr>
                <tr><td><b>TIU</b><span className="cell-sub">Tes Intelegensia Umum</span></td><td data-label="Soal">35</td><td data-label="Penilaian">Benar 5, salah atau kosong 0</td><td data-label="Nilai maksimal">175</td></tr>
                <tr><td><b>TKP</b><span className="cell-sub">Tes Karakteristik Pribadi</span></td><td data-label="Soal">45</td><td data-label="Penilaian">1 sampai 5 per jawaban, kosong 0</td><td data-label="Nilai maksimal">225</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section className="section alt" aria-labelledby="kisi-title">
        <div className="wrap">
          <h2 className="h" id="kisi-title">Kisi-kisi resmi SKD 2026</h2>
          <p className="h-sub">Daftar 21 sub-materi resmi yang diujikan menurut Lampiran I huruf F KepmenPANRB Nomor 674 Tahun 2026.</p>
          <div className="kisi-grid">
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
            Catatan pembaruan 2026: TIU verbal tidak lagi mencantumkan analogi kata dan TIU figural memakai penalaran matriks. Pelamar juga boleh memakai nilai SKD 2024 bila NIK, jenjang pendidikan, dan ambang batas 2026 terpenuhi.
          </p>
        </div>
      </section>
      <section className="section" aria-labelledby="rules-title">
        <div className="wrap">
          <h2 className="h" id="rules-title">Ambang batas per jenis formasi</h2>
          <div className="table-scroll" style={{ marginTop: 20 }}>
            <table className="rules-table">
              <thead><tr><th scope="col">Jenis formasi</th><th scope="col">Syarat lolos SKD</th><th scope="col">Formasi tersedia</th></tr></thead>
              <tbody>
                {RULES.map(([j, label, rule]) => (
                  <tr key={j}><td>{label}</td><td data-label="Syarat">{rule}</td><td data-label="Tersedia"><Suspense fallback={<Link className="text-link" href={formasiUrl({ jenis: j })}>Lihat formasi</Link>}><JenisLink jenis={j} /></Suspense></td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="source" style={{ marginTop: 16 }}>Sumber: KepmenPANRB Nomor 674 Tahun 2026. Pelamar formasi lulusan terbaik wajib berpredikat cumlaude dengan akreditasi A atau Unggul untuk perguruan tinggi dan prodi saat lulus. Kebutuhan khusus olahragawan berprestasi memakai ambang batas relatif dari nilai terendah pelamar di formasi tersebut.</p>
          <aside className="soon" aria-labelledby="soon-title">
            <div>
              <p className="soon-tag">Segera hadir</p>
              <h2 id="soon-title">Tryout SKD gratis</h2>
              <p>Latihan soal SKD lengkap dengan penilaian otomatis sesuai ambang batas 2026. Gratis untuk semua pelamar.</p>
            </div>
            <a className="btn btn-secondary" href="#sub-foot">Kabari saya lewat email</a>
          </aside>
        </div>
      </section>
    </>
  );
}

async function JenisLink({ jenis }: { jenis: string }) {
  await connection();
  const j = (await getOptions()).jenis.find((x) => x.value === jenis);
  return <Link className="text-link" href={formasiUrl({ jenis })}>{j ? `${formatNumber(j.formasi)} formasi, ${formatNumber(j.kursi)} kursi` : "Belum ada formasi"}</Link>;
}
