import type { Metadata } from "next";
import { breadcrumbLd, ldJson, ORG_ID, organizationLd, pageMeta, WEBSITE_ID } from "@/lib/seo";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getInstansiCompetition, getStats } from "@/lib/data";
import { formatNumber, formatSnapshot, SITE_URL } from "@/lib/format";

export const metadata: Metadata = pageMeta({
  title: "Tentang antiCPNS dan sumber data",
  description: "antiCPNS membantu pelamar mencari formasi CPNS 2026 dari data publik SSCASN. Baca sumber data, seberapa akurat, dan pernyataan bukan situs resmi.",
  path: "/tentang",
});

async function DataLine() {
  await connection();
  const s = await getStats();
  return <>{formatNumber(s.formasi)} formasi dan {formatNumber(s.kursi)} kursi dari {s.instansi} instansi{s.updatedAt ? `, diambil ${formatSnapshot(s.updatedAt)}` : ""}</>;
}

async function PelamarSourceLine() {
  await connection();
  const c = await getInstansiCompetition();
  if (!c.totals.pelamar) return <>Rilis resmi BKN terkait jumlah pelamar dan submit per instansi.</>;
  return <>Rilis resmi BKN hingga {c.asOfLabel}, memuat {formatNumber(c.totals.pelamar)} pelamar dan {formatNumber(c.totals.submit)} submit. Rasio persaingan dihitung dari jumlah pelamar dibagi kursi aktif instansi.</>;
}

const ABOUT_LD = {
  "@context": "https://schema.org",
  "@graph": [
    organizationLd(),
    {
      "@type": "AboutPage",
      name: "Tentang antiCPNS dan sumber data",
      url: `${SITE_URL}/tentang`,
      inLanguage: "id-ID",
      isPartOf: { "@id": WEBSITE_ID },
      about: { "@id": ORG_ID },
    },
    breadcrumbLd([["Beranda", "/"], ["Tentang", "/tentang"]]),
  ],
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ABOUT_LD) }} />
      <section className="page-head">
        <div className="wrap">
          <h1>Tentang antiCPNS</h1>
          <p className="lede-sm">Alat bantu gratis untuk mencari formasi CPNS 2026 yang sesuai dengan ijazah dan umurmu.</p>
        </div>
      </section>
      <section className="section alt">
        <div className="wrap prose">
          <h2>Bukan situs resmi</h2>
          <p>antiCPNS tidak berafiliasi dengan BKN, KemenPANRB, maupun instansi mana pun. Pendaftaran CPNS hanya melalui <a href="https://sscasn.bkn.go.id/" target="_blank" rel="noopener">SSCASN</a> dan tidak dipungut biaya. Waspadai pihak yang meminta bayaran atau menjanjikan kelulusan.</p>
          <h2>Dari mana datanya</h2>
          <p>Formasi diambil otomatis dari daftar formasi publik SSCASN. Saat ini memuat <Suspense fallback="data formasi CPNS"><DataLine /></Suspense>. Hanya formasi CPNS yang ditampilkan.</p>
          <ul>
            <li>Pelamar dan submit per instansi: <Suspense fallback="rilis resmi BKN"><PelamarSourceLine /></Suspense></li>
            <li>Jadwal seleksi: rilis BKN tentang pembukaan 27 Nov 2026 dan Surat BKN 7758/B-KS.04.01/SD/K/2026 sebagaimana dikutip media.</li>
            <li>Ambang batas dan format SKD: KepmenPANRB Nomor 674 Tahun 2026.</li>
            <li>Target 154.052 kursi CPNS nasional: BKN.</li>
          </ul>
          <h2>Seberapa akurat</h2>
          <p>Instansi masih mengunggah formasi selama masa pendaftaran, jadi data di sini bisa tertinggal dari SSCASN. Jika ada perbedaan, yang berlaku adalah SSCASN dan pengumuman resmi instansi. Temukan data keliru? <Link href="/kontak">Laporkan lewat halaman kontak</Link>.</p>
          <h2>Privasi</h2>
          <p>antiCPNS mencatat halaman yang dibuka dan tautan yang diklik untuk memperbaiki situs. Pencatatan ini tanpa cookie, tanpa layanan pihak ketiga, dan tanpa menyimpan alamat IP. Pengunjung dikenali dengan kode acak yang berganti setiap hari, jadi kunjunganmu tidak bisa diikuti dari hari ke hari. Jurusan dan instansi yang kamu cari ikut tercatat dari alamat halaman. Browser yang mengaktifkan Do Not Track tidak dicatat sama sekali. Pesan dari formulir kontak disimpan hanya untuk dibalas.</p>
          <h2>Tips memakai</h2>
          <ul>
            <li>Ketik jurusan persis seperti tertulis di ijazah. Nama yang mirip belum tentu dianggap sama oleh instansi.</li>
            <li>Buka halaman detail formasi untuk mengecek umur, jurusan, dan dokumen khusus.</li>
            <li>Alamat halaman pencarian menyimpan filter, jadi bisa disimpan atau dibagikan.</li>
          </ul>
        </div>
      </section>
    </>
  );
}
