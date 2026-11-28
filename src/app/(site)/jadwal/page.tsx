import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Roadmap } from "@/components/roadmap";
import { PHASES, scheduleSummary, todayWIB } from "@/lib/cpns";
import { getDokumenFrequency, getStats } from "@/lib/data";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = pageMeta({
  title: "Jadwal CPNS 2026: pendaftaran sampai pengumuman",
  description: `Jadwal seleksi CPNS 2026. Pendaftaran ${PHASES[0].date}, SKD ${PHASES[2].date}, pengumuman akhir ${PHASES[4].date}. Lengkap dengan persiapan tiap tahap.`,
  path: "/jadwal",
});

const PREP: { name: string; when: string; points: React.ReactNode[] }[] = [
  { name: "Pendaftaran", when: "27 Nov s.d. 15 atau 21 Des 2026", points: [
    <>Buat akun di <a href="https://daftar-sscasn.bkn.go.id/akun" target="_blank" rel="noopener">SSCASN</a> dan isi biodata sesuai KTP dan ijazah.</>,
    <>Pastikan nama jurusan di ijazah sama persis dengan yang tercantum di formasi. Cek lewat <Link href="/formasi">pencarian formasi</Link>.</>,
    <>Siapkan pindaian dokumen sesuai ketentuan instansi. Dokumen khusus yang paling sering diminta ada di bawah.</>,
    <>Baca <a href="https://sscasn.bkn.go.id/buku-petunjuk/" target="_blank" rel="noopener">buku petunjuk SSCASN</a> sebelum menyelesaikan pendaftaran.</>,
  ] },
  { name: "Seleksi administrasi", when: "s.d. 4 Jan 2027", points: [
    "Instansi memeriksa dokumen dan mengumumkan hasilnya melalui SSCASN.",
    "Jika dinyatakan tidak memenuhi syarat, perhatikan jadwal masa sanggah di pengumuman instansi.",
  ] },
  { name: "SKD berbasis komputer", when: "2 s.d. 21 Feb 2027", points: [
    "Cek jadwal dan lokasi ujian di kartu peserta yang dicetak dari SSCASN.",
    <>Pahami ambang batas sesuai jenis formasimu dan latih nilai dengan <Link href="/skd">kalkulator SKD</Link>.</>,
  ] },
  { name: "SKB", when: "30 Mar s.d. 6 Apr 2027", points: ["Materi dan bobot SKB ditentukan masing-masing instansi. Pantau pengumuman instansi pilihanmu."] },
  { name: "Pengumuman hasil akhir", when: "15 s.d. 20 Apr 2027", points: ["Nilai akhir menggabungkan hasil SKD dan SKB sesuai ketentuan yang berlaku.", "Hasil diumumkan melalui SSCASN dan situs instansi."] },
];

export default function Page() {
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>Jadwal seleksi CASN 2026</h1>
          <p className="lede-sm">Lima tahap dari pendaftaran 27 Nov 2026 sampai pengumuman akhir 20 Apr 2027.</p>
          <Suspense fallback={null}><Summary /></Suspense>
        </div>
      </section>
      <section className="timeline-sec" style={{ paddingTop: 0 }} aria-label="Roadmap jadwal">
        <div className="wrap">
          <Suspense fallback={<p className="muted">Memuat jadwal…</p>}><Road /></Suspense>
          <p className="source">Pembukaan 27 Nov 2026 dari rilis BKN. Rincian tahap dari Surat BKN 7758/B-KS.04.01/SD/K/2026 sebagaimana dikutip media. Tanggal penutupan pendaftaran masih berbeda di pemberitaan, yaitu 15 atau 21 Des, jadi pastikan di <a href="https://sscasn.bkn.go.id/" target="_blank" rel="noopener">SSCASN</a>. Awal seleksi administrasi pada bagan diperkirakan setelah pendaftaran ditutup.</p>
        </div>
      </section>
      <section className="section alt" aria-labelledby="prep-title">
        <div className="wrap">
          <h2 className="h reveal" id="prep-title">Yang perlu disiapkan di tiap tahap</h2>
          <p className="h-sub reveal">Ringkasan langkah praktis. Ketentuan rinci tetap mengikuti pengumuman resmi instansi.</p>
          <ol className="prep" style={{ marginTop: 28 }}>
            {PREP.map((s) => (
              <li key={s.name}><div><h3>{s.name}</h3><p className="when">{s.when}</p></div><ul>{s.points.map((pt, i) => <li key={i}>{pt}</li>)}</ul></li>
            ))}
          </ol>
        </div>
      </section>
      <section className="section" aria-labelledby="freq-title">
        <div className="wrap">
          <h2 className="h reveal" id="freq-title">Dokumen khusus yang paling sering diminta</h2>
          <p className="h-sub reveal">Dihitung dari persyaratan seluruh formasi CPNS di data SSCASN. Persyaratan umum lain diatur di pengumuman instansi.</p>
          <Suspense fallback={<p className="muted">Memuat…</p>}><Freq /></Suspense>
        </div>
      </section>
    </>
  );
}

async function Summary() {
  await connection();
  return <p className="road-now">{scheduleSummary(todayWIB())}</p>;
}

async function Road() {
  await connection(); // status tahap bergantung tanggal hari ini
  return <Roadmap today={todayWIB()} />;
}

async function Freq() {
  await connection();
  const [docs, stats] = await Promise.all([getDokumenFrequency(), getStats()]);
  return (
    <ol className="freq" style={{ marginTop: 24 }}>
      {docs.map((d) => (
        <li key={d.nama}>
          <p className="doc">{d.nama}</p>
          <div>
            <div className="meter" aria-hidden="true"><span style={{ ["--w" as string]: `${(d.formasi / stats.formasi) * 100}%` }} /></div>
            <p className="n">{formatNumber(d.formasi)} dari {formatNumber(stats.formasi)} formasi</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
