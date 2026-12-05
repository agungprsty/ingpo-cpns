import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { FunFactBoard, type FunFactItem } from "@/components/funfact-board";
import { ShareButton } from "@/components/share-button";
import { PHASES, SKD_UMUM } from "@/lib/cpns";
import { getFunFacts, getInstansiCompetition, getOptions, getStats } from "@/lib/data";
import { formatGaji, formatNumber, SITE_URL, SSCASN_URL } from "@/lib/format";
import { formatPct1, formatRatio, topPersaingan } from "@/lib/pelamar";
import { breadcrumbLd, ldJson, pageMeta, WEBSITE_ID } from "@/lib/seo";
import { formasiUrl } from "@/lib/url";

export const metadata: Metadata = pageMeta({
  title: "Fun fact CPNS 2026 per instansi dan umum",
  description: "Fakta penting CPNS 2026 yang sering terlewat: syarat khusus SK instansi, rasio pelamar BKN dan tingkat submit, tautan unduh SK resmi, hingga aturan SKD.",
  path: "/funfact",
});

type InstansiInsight = {
  tag: string;
  stat: string;
  desc: string;
  skUrl: string;
  skLabel?: string;
};

// Ringkasan detail penting dari SK & persyaratan instansi yang sering terlewat pelamar.
const INSTANSI_INSIGHTS: Record<string, InstansiInsight> = {
  "Kementerian Kehutanan": {
    tag: "Syarat terlewat",
    stat: "Transkrip asli",
    desc: "Transkrip nilai wajib scan asli bukan legalisir, digabung dengan tangkapan layar akreditasi saat lulus dalam 1 file. Sebanyak 3.104 formasi juga mencantumkan sertifikat kompetensi kehutanan.",
    skUrl: "https://casn.kehutanan.go.id/",
    skLabel: "Buka portal CASN Kemenhut",
  },
  "Kementerian Sosial": {
    tag: "Detail berkas",
    stat: "Pena hitam",
    desc: "Surat pernyataan 10 poin wajib diketik komputer dan ditandatangani pena bertinta hitam bermaterai Rp10.000. Posisi tertentu juga mensyaratkan surat penugasan Sekolah Rakyat.",
    skUrl: "https://sscasn.bkn.go.id/daftar-formasi/",
    skLabel: "Cek pengumuman di SSCASN",
  },
  "Mahkamah Agung RI": {
    tag: "Pola kuota",
    stat: "22 formasi",
    desc: "Sebanyak 4.430 kursi terpusat hanya pada 22 jenis formasi. Pelamar perlu memeriksa detail penempatan peradilan dan syarat bebas buta warna atau kesehatan di SK resmi.",
    skUrl: "https://www.pt-pontianak.go.id/attachments/article/1230/Pengumuman%20Pengadaan%20PNS%20MA%20Tahun%20Anggaran%202026_signed.pdf",
    skLabel: "Unduh PDF SK Mahkamah Agung",
  },
  "Kementerian Kelautan dan Perikanan": {
    tag: "Sertifikat wajib",
    stat: "BST / BST-F",
    desc: "Sebanyak 83 formasi teknis pelayaran dan perikanan mensyaratkan sertifikat Basic Safety Training yang sering baru disadari pelamar menjelang tutup pendaftaran.",
    skUrl: "https://sdmao.kkp.go.id/article/pengumuman/pengadaan-pegawai-negeri-sipil-di-lingkungan-kementerian-kelautan-dan-perikanan-tahun-anggaran-2026/detail/",
    skLabel: "Buka pengumuman resmi KKP",
  },
  "Badan Pengawasan Keuangan dan Pembangunan": {
    tag: "Verifikasi kampus",
    stat: "Akreditasi lulus",
    desc: "Bukti akreditasi perguruan tinggi dan program studi harus sesuai tahun kelulusan di ijazah, bukan akreditasi terbaru saat mendaftar.",
    skUrl: "https://www.bpkp.go.id/assets//pengumuman/file/1/20261127161700%20Pengumuman%20Pengadaan%20PNS%20BPKP%20TA%202026_signed.pdf",
    skLabel: "Unduh PDF SK BPKP",
  },
  "Kejaksaan Republik Indonesia": {
    tag: "Syarat fisik & status",
    stat: "SK Kejaksaan",
    desc: "Beberapa jabatan fungsional memiliki syarat khusus seperti batas tinggi badan, ketajaman penglihatan, hingga status belum menikah sesuai pengumuman resmi Kejaksaan.",
    skUrl: "https://rekrutmen.kejaksaan.go.id/media/pengumuman/2026/PENG-1_2026_Pengadaan_CPNS_2026_signed.pdf",
    skLabel: "Unduh PDF SK Kejaksaan RI",
  },
  "Badan Gizi Nasional": {
    tag: "Penempatan daerah",
    stat: "552 formasi",
    desc: "Formasi tersebar luas di ratusan titik layanan gizi daerah dengan syarat kualifikasi spesifik dan surat pernyataan bersedia ditempatkan di seluruh wilayah.",
    skUrl: "https://www.bgn.go.id/news/pengumuman/pengumuman-seleksi-cpns-badan-gizi-nasional-tahun-anggaran-2026",
    skLabel: "Buka pengumuman resmi BGN",
  },
  "Kementerian Hukum": {
    tag: "Aturan dokumen",
    stat: "1 PDF berwarna",
    desc: "Transkrip nilai asli, bukti akreditasi PDDikti atau BAN-PT saat lulus, dan penyetaraan ijazah luar negeri harus digabung menjadi 1 dokumen scan berwarna.",
    skUrl: "https://casn.kemenkum.go.id/download/1",
    skLabel: "Unduh PDF SK Kemenkum",
  },
  "Kementerian Hak Asasi Manusia": {
    tag: "Ketelitian berkas",
    stat: "1.000 kursi",
    desc: "Hanya terbagi dalam 16 formasi sehingga verifikasi administrasi sangat ketat pada kesesuaian nama jurusan ijazah dan format surat lamaran bermeterai.",
    skUrl: "https://cdn3.kemenham.go.id/Pengumuman%20Pengadaan%20CPNS%20Kementerian%20HAM%20TA%202026.pdf",
    skLabel: "Unduh PDF SK Kemenham",
  },
  "Kementerian Koperasi": {
    tag: "Sebaran kuota",
    stat: "274 formasi",
    desc: "Membuka 986 kursi dengan banyak jabatan analis dan pengawas koperasi yang mensyaratkan ketelitian unggah dokumen asli berwarna sesuai ketentuan SK.",
    skUrl: "https://berkas.kop.go.id/Pengumuman_Seleksi_CalonPNS_2026.pdf",
    skLabel: "Unduh PDF SK Kemenkop",
  },
  "Badan Pemeriksa Keuangan": {
    tag: "Bukti akreditasi",
    stat: "Scan asli",
    desc: "Transkrip hasil legalisir berisiko gugur administrasi karena syarat mewajibkan scan berwarna transkrip asli beserta bukti akreditasi saat tahun kelulusan.",
    skUrl: "https://rekrutmen-asn.bpk.go.id/wp-content/uploads/2026/11/1-S.Peng-Pengumuman-Tentang-Pengadaan-Calon-Pegawai-Negeri-Sipil-Pada-Pelaksana-Badan-Pemeriksa-Keuangan-TA-2026.pdf",
    skLabel: "Unduh PDF SK BPK",
  },
  "Kepolisian Negara": {
    tag: "Sebaran ketat",
    stat: "633 formasi",
    desc: "Sebanyak 750 kursi tersebar di 633 formasi berbeda, sehingga rata-rata hanya membuka 1 sampai 2 kursi per satuan kerja dan lokasi.",
    skUrl: "https://sscasn.bkn.go.id/daftar-formasi/",
    skLabel: "Cek pengumuman di SSCASN",
  },
  "Badan Siber dan Sandi Negara": {
    tag: "Seleksi lanjutan",
    stat: "2 formasi",
    desc: "Membuka 200 kursi hanya dalam 2 formasi dengan ketentuan khusus SKB teknis keamanan siber dan pemeriksaan kesehatan sesuai SK BSSN.",
    skUrl: "https://www.bssn.go.id/media/uploads/2026/11/PUM-Seleksi-Pengadaan-CPNS-BSSN-TA-2026_revisi-BKN.pdf",
    skLabel: "Unduh PDF SK BSSN",
  },
  "Kementerian Kesehatan": {
    tag: "Terlonggar & STR",
    stat: "0,96x | 99,9% STR",
    desc: "Paling longgar secara nasional saat ini dengan rasio di bawah 1 pelamar per kursi. Hampir seluruh formasi mewajibkan STR aktif dan 1.980 formasi menerima pelamar di atas 35 tahun.",
    skUrl: "https://casn.kemkes.go.id/",
    skLabel: "Buka portal CASN Kemenkes",
  },
  "Kementerian Imigrasi dan Pemasyarakatan": {
    tag: "Kuota besar",
    stat: "10.629 kursi",
    desc: "Pembuka kursi terbesar ketiga setelah Kemenhut dan Kemenkes. Menarik 62.059 pelamar dengan rasio sedang 5,8x karena kuotanya tersebar di ratusan unit pelaksana teknis.",
    skUrl: "https://sscasn.bkn.go.id/daftar-formasi/",
    skLabel: "Cek pengumuman di SSCASN",
  },
  "Badan Pusat Statistik": {
    tag: "Rasio longgar",
    stat: "3,9x | 7.285 kursi",
    desc: "Membuka 7.285 kursi hanya dalam 135 formasi dengan kisaran gaji Rp6,79–9,41 jt per bulan. Meski pelamar mencapai 28.378 orang, rasionya tetap tergolong longgar.",
    skUrl: "https://casn.bps.go.id/",
    skLabel: "Buka portal CASN BPS",
  },
  "Kementerian Agama": {
    tag: "Gaji awal tinggi",
    stat: "1,4x | Rp7,98 jt+",
    desc: "Kisaran gaji awal mulai Rp7,98 jt per bulan dengan rasio persaingan baru 1,4x. Sebanyak 328 formasi dosen dan jabatan tertentu menerima pelamar di atas 35 tahun.",
    skUrl: "https://casn.kemenag.go.id/",
    skLabel: "Buka portal CASN Kemenag",
  },
  "Kementerian Pendidikan Dasar dan Menengah": {
    tag: "Sebaran unit",
    stat: "1.229 formasi",
    desc: "Sebanyak 814 dari 1.229 formasi hanya membuka 1 kursi per satuan kerja, jadi periksa kesesuaian unit penempatan dan nama ijazah sebelum mengunci pilihan.",
    skUrl: "https://casn.kemdikbud.go.id/",
    skLabel: "Buka portal CASN Kemendikdasmen",
  },
  "Kementerian Pertanian": {
    tag: "Persaingan ketat",
    stat: "11,4x | 1.013 formasi",
    desc: "Menarik 26.942 pelamar untuk 2.364 kursi dengan rasio ketat 11,4x. Lebih dari separuh formasi membuka 1 kursi per lokasi balai atau unit teknis.",
    skUrl: "https://casn.pertanian.go.id/",
    skLabel: "Buka portal CASN Kementan",
  },
  "Kementerian Keuangan": {
    tag: "Gaji kompetitif",
    stat: "Rp11,24 jt maks",
    desc: "Menawarkan penghasilan hingga Rp11,24 jt per bulan dengan 1.915 kursi di 158 formasi. Rasio pelamar sementara berada di level sedang 6,0x.",
    skUrl: "https://rekrutmen.kemenkeu.go.id/",
    skLabel: "Buka portal Rekrutmen Kemenkeu",
  },
  "Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional": {
    tag: "Persaingan sedang",
    stat: "4,4x | 1.049 kursi",
    desc: "Membuka 1.049 kursi di 173 formasi dengan kisaran penghasilan hingga Rp9,16 jt per bulan dan tingkat submit baru 22,1% dari 4.641 pelamar.",
    skUrl: "https://sscasn.bkn.go.id/daftar-formasi/",
    skLabel: "Cek pengumuman di SSCASN",
  },
  "Badan Intelijen Negara": {
    tag: "Submit terendah",
    stat: "7,8% submit",
    desc: "Memiliki persentase submit paling rendah dari seluruh instansi, baru 154 dari 1.963 pelamar. Sebanyak 155 dari 202 formasi hanya menyediakan 1 kursi.",
    skUrl: "https://sscasn.bkn.go.id/daftar-formasi/",
    skLabel: "Cek pengumuman di SSCASN",
  },
  "Kementerian Luar Negeri": {
    tag: "Formasi ringkas",
    stat: "24 formasi",
    desc: "Sebanyak 285 kursi terpusat hanya pada 24 formasi dengan penghasilan hingga Rp10,00 jt per bulan dan tingkat submit masih 18,1% dari 1.620 pelamar.",
    skUrl: "https://e-cpns.kemlu.go.id/",
    skLabel: "Buka portal CPNS Kemlu",
  },
};

export default function FunFactPage() {
  return (
    <Suspense fallback={<section className="page-head alt"><div className="wrap"><h1>Fun fact CPNS 2026</h1></div></section>}>
      <FunFactContent />
    </Suspense>
  );
}

async function FunFactContent() {
  await connection();
  const [stats, opts, ff, comp] = await Promise.all([getStats(), getOptions(), getFunFacts(), getInstansiCompetition()]);
  const { ketat, longgar } = topPersaingan(comp.items, 1);
  const topKetat = ketat[0];
  const topLonggar = longgar[0];
  const mostPelamar = [...comp.items].filter((i) => i.pelamar !== null).sort((a, b) => (b.pelamar ?? 0) - (a.pelamar ?? 0))[0];
  const withSubmitPct = comp.items.filter((i): i is typeof i & { submitPct: number; pelamar: number; submit: number } => i.submitPct !== null && i.pelamar !== null && i.submit !== null);
  const topSubmit = [...withSubmitPct].sort((a, b) => b.submitPct - a.submitPct)[0];
  const lowSubmit = [...withSubmitPct].sort((a, b) => a.submitPct - b.submitPct)[0];
  const tertinggiGmin = [...comp.items].filter((i): i is typeof i & { gmin: number } => i.gmin !== null).sort((a, b) => b.gmin - a.gmin)[0];
  const totalKhusus = ff.khusus.cumlaude.kursi + ff.khusus.disabilitas.kursi + ff.khusus.papua.kursi;

  const generalFacts: FunFactItem[] = [
    ...(comp.totals.pelamar > 0
      ? [{
          id: "pelamar-submit",
          category: "umum" as const,
          tag: "Pelamar BKN",
          stat: formatPct1(comp.totals.submit, comp.totals.pelamar),
          title: `Baru ${formatPct1(comp.totals.submit, comp.totals.pelamar)} pelamar yang sudah submit`,
          desc: `Dari ${formatNumber(comp.totals.pelamar)} pelamar yang memilih formasi hingga ${comp.asOfLabel}, baru ${formatNumber(comp.totals.submit)} orang yang menyelesaikan pendaftaran. Rata-rata nasional saat ini ${formatRatio(comp.totals.ratio)} per kursi.`,
          href: "/instansi?urut=ketat",
          cta: "Lihat persaingan semua instansi",
        }]
      : []),
    ...(topKetat && mostPelamar && mostPelamar.pelamar !== null && mostPelamar.ratio !== null
      ? [{
          id: "pelamar-vs-rasio",
          category: "umum" as const,
          tag: "Rasio persaingan",
          stat: `${formatRatio(topKetat.ratio)} vs ${formatRatio(mostPelamar.ratio)}`,
          title: "Pelamar terbanyak belum tentu paling ketat",
          desc: `${mostPelamar.nama} punya pelamar terbanyak sebanyak ${formatNumber(mostPelamar.pelamar)} orang, namun rasionya hanya ${formatRatio(mostPelamar.ratio)} karena membuka ${formatNumber(mostPelamar.kursi)} kursi. Sebaliknya, ${topKetat.nama} hanya ${formatNumber(topKetat.pelamar)} pelamar tetapi rasionya ${formatRatio(topKetat.ratio)} untuk ${formatNumber(topKetat.kursi)} kursi.${topLonggar ? ` Paling longgar saat ini adalah ${topLonggar.nama} di ${formatRatio(topLonggar.ratio)}.` : ""}`,
          href: "/instansi?urut=ketat",
          cta: "Bandingkan 22 instansi",
        }]
      : []),
    ...(ff.singleSeat > 0 && stats.formasi > 0
      ? [{
          id: "single-seat",
          category: "umum" as const,
          tag: "Pola formasi",
          stat: formatPct1(ff.singleSeat, stats.formasi),
          title: "Mayoritas formasi hanya membuka 1 kursi",
          desc: `Sebanyak ${formatNumber(ff.singleSeat)} dari ${formatNumber(stats.formasi)} formasi hanya menyediakan 1 kursi per lokasi penempatan. Artinya hanya peringkat 1 yang lolos pada mayoritas formasi tersebut.`,
          href: "/formasi",
          cta: "Cari formasi berkuota besar",
        }]
      : []),
    ...(ff.slta.kursi > 0 && stats.kursi > 0
      ? [{
          id: "kuota-slta",
          category: "umum" as const,
          tag: "Lulusan SMA",
          stat: `${formatNumber(ff.slta.kursi)} kursi`,
          title: `Lulusan SLTA sederajat kebagian ${formatPct1(ff.slta.kursi, stats.kursi)} total kursi`,
          desc: `Tercatat ${formatNumber(ff.slta.formasi)} formasi menerima ijazah SLTA SEDERAJAT dengan total ${formatNumber(ff.slta.kursi)} kursi aktif di SSCASN.`,
          href: formasiUrl({ pendidikan: "SLTA SEDERAJAT" }),
          cta: "Lihat formasi SLTA sederajat",
        }]
      : []),
    ...(ff.over35.kursi > 0
      ? [{
          id: "usia-di-atas-35",
          category: "umum" as const,
          tag: "Batas usia",
          stat: `${formatNumber(ff.over35.kursi)} kursi`,
          title: "Tidak semua CPNS dibatasi usia maksimal 35 tahun",
          desc: `Ada ${formatNumber(ff.over35.formasi)} formasi dengan ${formatNumber(ff.over35.kursi)} kursi yang menerima pelamar di atas 35 tahun, terutama pada dokter spesialis, peneliti, dan dosen.`,
          href: formasiUrl({ umur: "38" }),
          cta: "Cek formasi usia di atas 35 tahun",
        }]
      : []),
    ...(ff.mostJurusan && ff.mostJurusan.jurusanCount > 10
      ? [{
          id: "multi-jurusan",
          category: "umum" as const,
          tag: "Lintas jurusan",
          stat: `${formatNumber(ff.mostJurusan.jurusanCount)} jurusan`,
          title: "Satu formasi bisa menerima ratusan jurusan sekaligus",
          desc: `Posisi ${ff.mostJurusan.namaJabatan} di ${ff.mostJurusan.instansi} terbuka bagi ${formatNumber(ff.mostJurusan.jurusanCount)} kualifikasi pendidikan berbeda dalam satu formasi.`,
          href: `/formasi/${ff.mostJurusan.id}`,
          cta: "Lihat daftar jurusannya",
        }]
      : []),
    ...(topSubmit && lowSubmit && topSubmit.nama !== lowSubmit.nama
      ? [{
          id: "submit-gap",
          category: "umum" as const,
          tag: "Kecepatan submit",
          stat: `${formatPct1(topSubmit.submit, topSubmit.pelamar)} vs ${formatPct1(lowSubmit.submit, lowSubmit.pelamar)}`,
          title: "Kesenjangan pelamar yang sudah submit antar instansi sangat lebar",
          desc: `${topSubmit.nama} mencatat tingkat submit tertinggi sebesar ${formatPct1(topSubmit.submit, topSubmit.pelamar)}, sedangkan ${lowSubmit.nama} baru ${formatPct1(lowSubmit.submit, lowSubmit.pelamar)}. Lonjakan submit masih sangat mungkin terjadi menjelang tutup pendaftaran.`,
          href: "/instansi?urut=submit",
          cta: "Urutkan berdasarkan submit",
        }]
      : []),
    ...(totalKhusus > 0
      ? [{
          id: "jalur-khusus",
          category: "umum" as const,
          tag: "Jalur khusus",
          stat: `${formatNumber(totalKhusus)} kursi`,
          title: "Kuota khusus untuk Cumlaude, Disabilitas, dan Putra/Putri Papua",
          desc: "Ketiga jalur khusus berikut memiliki ambang batas SKD tersendiri sesuai KepmenPANRB 674/2026:",
          details: [
            { label: "Putra/Putri Papua", note: `${formatNumber(ff.khusus.papua.kursi)} kursi di ${formatNumber(ff.khusus.papua.formasi)} formasi.` },
            { label: "Penyandang Disabilitas", note: `${formatNumber(ff.khusus.disabilitas.kursi)} kursi di ${formatNumber(ff.khusus.disabilitas.formasi)} formasi.` },
            { label: "Lulusan Terbaik atau Cumlaude", note: `${formatNumber(ff.khusus.cumlaude.kursi)} kursi di ${formatNumber(ff.khusus.cumlaude.formasi)} formasi.` },
          ],
          href: "/skd",
          cta: "Cek ambang batas tiap jalur",
        }]
      : []),
    ...(tertinggiGmin
      ? [{
          id: "gaji-bawah-tertinggi",
          category: "umum" as const,
          tag: "Penghasilan",
          stat: `${formatGaji(tertinggiGmin.gmin, tertinggiGmin.gmax) ?? "-"}`,
          title: `${tertinggiGmin.nama} punya batas bawah gaji tertinggi`,
          desc: `Kisaran penghasilan terendah yang dicantumkan mulai ${formatGaji(tertinggiGmin.gmin, tertinggiGmin.gmin)} per bulan, melampaui batas atas mayoritas instansi lainnya di SSCASN.`,
          href: formasiUrl({ instansi: tertinggiGmin.nama }),
          cta: `Lihat formasi ${tertinggiGmin.nama}`,
        }]
      : []),
    {
      id: "total-kursi",
      category: "umum",
      tag: "Kuota aktif",
      stat: `${formatNumber(stats.kursi)} kursi`,
      title: `${formatNumber(stats.formasi)} formasi dari ${formatNumber(stats.instansi)} instansi tayang di SSCASN`,
      desc: "Seluruh formasi CPNS aktif di atas diperbarui otomatis tiap jam dari portal resmi SSCASN BKN.",
      href: "/formasi",
      cta: "Lihat semua formasi",
    },
    ...(ff.maxGaji
      ? [{
          id: "max-gaji",
          category: "umum" as const,
          tag: "Penghasilan",
          stat: formatGaji(ff.maxGaji.gaji, ff.maxGaji.gaji) ?? "-",
          title: "Penghasilan tertinggi yang tercatat di SSCASN",
          desc: `Tercantum pada formasi ${ff.maxGaji.namaJabatan} di ${ff.maxGaji.instansi}.`,
          href: `/formasi/${ff.maxGaji.id}`,
          cta: "Lihat detail formasi",
        }]
      : []),
    ...(ff.maxKursi
      ? [{
          id: "max-kursi",
          category: "umum" as const,
          tag: "Kuota jabatan",
          stat: `${formatNumber(ff.maxKursi.jumlah)} kursi`,
          title: "Satu jabatan dengan kuota terbanyak",
          desc: `Dibuka oleh ${ff.maxKursi.instansi} untuk posisi ${ff.maxKursi.namaJabatan}.`,
          href: `/formasi/${ff.maxKursi.id}`,
          cta: "Lihat detail formasi",
        }]
      : []),
    ...(opts.pendidikan[0]
      ? [{
          id: "top-jurusan",
          category: "umum" as const,
          tag: "Jurusan",
          stat: `${formatNumber(opts.pendidikan[0].kursi)} kursi`,
          title: `Jurusan ${opts.pendidikan[0].value} paling banyak dibuka`,
          desc: "Menempati jumlah kursi terbanyak dibandingkan jurusan lain pada data SSCASN saat ini.",
          href: formasiUrl({ pendidikan: opts.pendidikan[0].value }),
          cta: "Lihat formasi jurusan ini",
        }]
      : []),
    ...(ff.maxUsia?.usiaMax
      ? [{
          id: "max-usia",
          category: "umum" as const,
          tag: "Batas usia",
          stat: `${ff.maxUsia.usiaMax} tahun`,
          title: "Batas usia pelamar tertinggi yang dibuka",
          desc: `Tersedia pada formasi ${ff.maxUsia.namaJabatan} di ${ff.maxUsia.instansi}.`,
          href: `/formasi/${ff.maxUsia.id}`,
          cta: "Cek syarat usianya",
        }]
      : []),
    {
      id: "butuh-str",
      category: "umum",
      tag: "Syarat khusus",
      stat: `${formatNumber(ff.butuhStr)} formasi`,
      title: "Formasi yang mewajibkan STR aktif",
      desc: "Umumnya pada rumpun tenaga kesehatan yang mensyaratkan Surat Tanda Registrasi berlaku saat mendaftar.",
      href: "/formasi",
      cta: "Cari formasi kesehatan",
    },
    {
      id: "skd-scoring",
      category: "umum",
      tag: "Aturan SKD",
      stat: `${SKD_UMUM.twk} / ${SKD_UMUM.tiu} / ${SKD_UMUM.tkp}`,
      title: "Jawaban salah di SKD tidak mengurangi nilai",
      desc: "TWK dan TIU bernilai 5 per jawaban benar dan 0 bila salah, sedangkan TKP selalu memberi poin 1 sampai 5 di setiap soal.",
      href: "/skd",
      cta: "Coba kalkulator SKD",
    },
    {
      id: "phases-count",
      category: "umum",
      tag: "Lini masa",
      stat: `${PHASES.length} tahap`,
      title: "Rangkaian seleksi dari daftar hingga NIP",
      desc: "Mulai dari pendaftaran SSCASN, seleksi administrasi, SKD berbasis CAT, SKB, sampai pengumuman kelulusan akhir.",
      href: "/jadwal",
      cta: "Lihat jadwal lengkap",
    },
    {
      id: "full-cat",
      category: "umum",
      tag: "SKB Full CAT",
      stat: "100% CAT BKN",
      title: "Instansi dengan SKB Full CAT tanpa tes tambahan non-CAT",
      desc: "Penilaian SKB murni dari skor komputer CAT BKN tanpa tes fisik, psikotes, atau wawancara tambahan:",
      details: [
        { label: "Kementerian Koperasi", note: "SKB seluruhnya berbasis CAT BKN." },
        { label: "Badan Gizi Nasional", note: "Seluruh formasi menggunakan SKB CAT BKN." },
        { label: "BPKP", note: "SKB berbasis CAT BKN untuk formasi auditor dan teknis." },
        { label: "Kementerian Sosial", note: "Sebagian besar formasi teknis menggunakan CAT BKN." },
        { label: "Kemenkes, Kemkomdigi, BKKBN, KPU, Bawaslu", note: "Menerapkan SKB 100% CAT BKN tanpa tes fisik atau wawancara." },
      ],
      href: "/instansi",
      cta: "Bandingkan instansi",
    },
    {
      id: "non-full-cat",
      category: "umum",
      tag: "SKB Non-CAT",
      stat: "CAT + Tambahan",
      title: "Instansi dengan SKB tambahan di luar CAT BKN",
      desc: "Selain SKB CAT BKN, instansi berikut menambahkan tahapan seleksi khusus sesuai karakter jabatannya:",
      details: [
        { label: "Kejaksaan Republik Indonesia", note: "Kesehatan fisik, kesehatan jiwa, psikotes, dan wawancara." },
        { label: "Kementerian Hukum", note: "Kesamaptaan atau pengamatan fisik, psikotes, dan wawancara." },
        { label: "Kementerian Hak Asasi Manusia", note: "Psikotes, pemeriksaan kesehatan/fisik, dan wawancara." },
        { label: "Kementerian Kehutanan", note: "Kesamaptaan fisik dan kesehatan khusus Polisi Kehutanan & Manggala Agni." },
        { label: "Kepolisian Negara", note: "Psikotes, kesehatan, kesamaptaan jasmani, dan mental kepribadian." },
        { label: "Badan Siber dan Sandi Negara", note: "Psikotes, tes kesehatan, dan uji teknis sesuai SK BSSN." },
        { label: "Mahkamah Agung RI", note: "Psikotes dan wawancara khusus Analis Perkara Peradilan." },
        { label: "Badan Pemeriksa Keuangan", note: "Psikotes dan wawancara untuk jabatan pemeriksa tertentu." },
        { label: "Kementerian Kelautan dan Perikanan", note: "Uji praktik atau kesehatan pelayaran pada jabatan pengawas & awak kapal." },
      ],
      href: "/jadwal",
      cta: "Lihat persiapan SKB",
    },
  ];

  const instansiFacts: FunFactItem[] = opts.instansi.map((ins) => {
    const custom = INSTANSI_INSIGHTS[ins.value];
    return {
      id: `ins-${ins.slug}`,
      category: "instansi",
      tag: custom?.tag ?? "Catatan SK instansi",
      stat: custom?.stat ?? `${formatNumber(ins.formasi)} formasi`,
      title: ins.value,
      desc: custom?.desc ?? `Membuka ${formatNumber(ins.kursi)} kursi dalam ${formatNumber(ins.formasi)} formasi. Pastikan membaca SK pengumuman resmi instansi sebelum mengunggah berkas.`,
      instansi: ins.value,
      skUrl: custom?.skUrl ?? SSCASN_URL,
      skLabel: custom?.skLabel ?? "Cek pengumuman di SSCASN",
      href: formasiUrl({ instansi: ins.value }),
      cta: "Lihat formasi instansi ini",
    };
  });

  const allFacts = [...generalFacts, ...instansiFacts];
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "Fun fact CPNS 2026 per instansi dan umum",
        url: `${SITE_URL}/funfact`,
        inLanguage: "id-ID",
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: allFacts.length,
          itemListElement: allFacts.slice(0, 12).map((f, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: f.title,
            description: f.desc,
          })),
        },
      },
      breadcrumbLd([["Beranda", "/"], ["Fun fact CPNS 2026", "/funfact"]]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      <section className="page-head alt">
        <div className="wrap">
          <h1>Fun fact CPNS 2026</h1>
          <p className="lede-sm">
            Ringkasan fakta persaingan BKN, catatan syarat SK instansi, dan detail SSCASN yang sering terlewat calon pelamar.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <FunFactBoard facts={allFacts} instansiList={opts.instansi.map((i) => i.value)} />
          <div className="cta-row" style={{ marginTop: 32 }}>
            <ShareButton
              title="Fun fact CPNS 2026 | antiCPNS"
              text="Cek fakta persaingan BKN dan syarat penting SK instansi CPNS 2026 di antiCPNS."
              url={`${SITE_URL}/funfact`}
              label="Bagikan halaman ini"
            />
          </div>
        </div>
      </section>
    </>
  );
}
