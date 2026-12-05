import { connection } from "next/server";
import { PHASES, SKD_UMUM } from "@/lib/cpns";
import { getInstansiCompetition, getOptions, getStats } from "@/lib/data";
import { formatNumber, formatSnapshot, SITE_URL } from "@/lib/format";
import { formatPct1, formatRatio } from "@/lib/pelamar";
import { SITE_NAME } from "@/lib/seo";
import { formasiUrl } from "@/lib/url";

export async function GET() {
  await connection();
  const [stats, opts, comp] = await Promise.all([getStats(), getOptions(), getInstansiCompetition()]);
  const updated = stats.updatedAt ? formatSnapshot(stats.updatedAt) : "berkala";

  const lines: string[] = [
    `# ${SITE_NAME}`,
    "",
    `> Alat bantu gratis berbahasa Indonesia untuk mencari formasi CPNS 2026 sesuai jurusan di ijazah, membandingkan rasio persaingan pelamar BKN per instansi, memeriksa jadwal seleksi, dan menghitung ambang batas SKD. Bukan situs resmi pemerintah; data formasi bersumber dari publik SSCASN BKN dan data pelamar dari rilis resmi BKN.`,
    "",
    "## Ringkasan Data CPNS 2026 Terkini",
    `- Formasi aktif SSCASN: ${formatNumber(stats.formasi)} formasi, ${formatNumber(stats.kursi)} kursi, ${stats.instansi} instansi (diperbarui ${updated})`,
    ...(comp.totals.pelamar > 0
      ? [
          `- Pelamar memilih formasi BKN: ${formatNumber(comp.totals.pelamar)} pelamar`,
          `- Pelamar sudah submit BKN: ${formatNumber(comp.totals.submit)} (${formatPct1(comp.totals.submit, comp.totals.pelamar)})`,
          `- Rata-rata rasio nasional: ${formatRatio(comp.totals.ratio)} pelamar per 1 kursi (data BKN hingga ${comp.asOfLabel})`,
        ]
      : []),
    "",
    "## Halaman Utama",
    `- [Beranda](${SITE_URL}/): Pencarian cepat jurusan, ringkasan pelamar nasional, peta persaingan, jadwal, dan FAQ CPNS 2026`,
    `- [Daftar Formasi](${SITE_URL}/formasi): Saring ${formatNumber(stats.formasi)} formasi berdasarkan jurusan ijazah, umur, instansi, dan jenis formasi`,
    `- [Instansi dan Persaingan](${SITE_URL}/instansi): Perbandingan ${comp.items.length} instansi berdasarkan kuota kursi, jumlah pelamar, jumlah submit, rasio persaingan, dan gaji`,
    `- [Bantu Pilih Formasi](${SITE_URL}/bantu-pilih): Rekomendasi formasi CPNS 2026 berdasarkan jurusan ijazah, wilayah penempatan, prioritas, jenis SKB, dan perbandingan langsung 2 instansi`,
    `- [Jadwal Seleksi CPNS 2026](${SITE_URL}/jadwal): 5 tahapan seleksi dari 27 Nov 2026 sampai 20 Apr 2027 beserta dokumen khusus tersering`,
    `- [Ambang Batas dan Kalkulator SKD](${SITE_URL}/skd): Aturan KepmenPANRB Nomor 674 Tahun 2026 dan kalkulator nilai tryout TWK/TIU/TKP`,
    `- [Fun Fact CPNS 2026](${SITE_URL}/funfact): 41 fakta data pelamar BKN, kuota SLTA/usia di atas 35 tahun, jalur khusus, dan catatan syarat SK seluruh 22 instansi`,
    `- [Tentang dan Sumber Data](${SITE_URL}/tentang): Metodologi, sumber data resmi, dan disclaimer non-afiliasi`,
    "",
    "## Jadwal Seleksi CPNS 2026",
    ...PHASES.map((p) => `- ${p.name}: ${p.date}`),
    "- Sumber: Rilis BKN dan Surat BKN 7758/B-KS.04.01/SD/K/2026. Pendaftaran resmi hanya di https://sscasn.bkn.go.id/.",
    "",
    "## Ambang Batas SKD CPNS 2026 (KepmenPANRB 674/2026)",
    `- Umum: TWK minimal ${SKD_UMUM.twk}, TIU minimal ${SKD_UMUM.tiu}, TKP minimal ${SKD_UMUM.tkp} (110 soal, 100 menit, nilai maksimal 550)`,
    "- Lulusan terbaik atau cumlaude: Total minimal 311 dan TIU minimal 85",
    "- Penyandang disabilitas: Total minimal 286 dan TIU minimal 60",
    "- Putra/putri Papua: Total minimal 286 dan TIU minimal 60",
    "",
    "## Peta Persaingan Instansi CPNS 2026",
    ...comp.items.map((i) => {
      const ratioPart = i.ratio !== null && i.pelamar !== null && i.submit !== null
        ? `${formatNumber(i.pelamar)} pelamar, ${formatNumber(i.submit)} submit, rasio ${formatRatio(i.ratio)} (${i.level?.label ?? "-"})`
        : "data pelamar belum dirilis BKN";
      return `- [${i.nama}](${SITE_URL}${formasiUrl({ instansi: i.nama })}): ${formatNumber(i.kursi)} kursi, ${formatNumber(i.formasi)} formasi, ${ratioPart}`;
    }),
    "",
    "## Jurusan dengan Kursi Terbanyak",
    ...opts.pendidikan.slice(0, 15).map((o) => `- [${o.value}](${SITE_URL}${formasiUrl({ pendidikan: o.value })}): ${formatNumber(o.kursi)} kursi`),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
