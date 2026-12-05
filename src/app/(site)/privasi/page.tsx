import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Kebijakan privasi akun dan data tryout",
  description: "Penjelasan jenis data yang dikumpulkan antiCPNS untuk akun peserta tryout SKD, cookie sesi, retensi data, dan hak unduh atau hapus akun.",
  path: "/privasi",
});

export default function PrivasiPage() {
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>Kebijakan privasi</h1>
          <p className="lede-sm">Ringkasan transparan mengenai data akun peserta, cookie fungsional, dan kendali penuh atas datamu di antiCPNS.</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap prose">
          <h2>Data yang kami kumpulkan</h2>
          <ul>
            <li>Untuk akun peserta: alamat email, kata sandi dalam bentuk hash terenkripsi satu arah, nama panggilan, serta preferensi opsional berupa jenis formasi target dan jurusan.</li>
            <li>Untuk tryout SKD: jawaban soal, skor per subtes, durasi pengerjaan, dan riwayat paket yang kamu kerjakan.</li>
            <li>Kami tidak mengumpulkan NIK, nomor telepon, alamat rumah, maupun foto pribadi.</li>
          </ul>
          <h2>Penggunaan cookie</h2>
          <p>
            Analitik kunjungan halaman publik berjalan tanpa cookie pelacakan. Saat kamu masuk ke akun peserta, antiCPNS menyimpan satu cookie sesi fungsional bernama <code>ingpo_sess</code> agar kamu tetap masuk dan dapat mengakses ruang belajar serta riwayat tryout.
          </p>
          <h2>Masa simpan dan keamanan</h2>
          <p>
            Kata sandi disimpan sebagai hash <code>scrypt</code> dengan salt acak per akun sehingga tidak dapat dibaca kembali oleh siapa pun. Sesi login tersimpan dalam bentuk hash di database, berlaku maksimal 30 hari tidak aktif dan batas absolut 180 hari.
          </p>
          <h2>Hak atas datamu</h2>
          <p>
            Melalui <Link href="/home/pengaturan">halaman profil dan keamanan akun</Link>, kamu dapat mengunduh salinan seluruh data profil dan riwayat tryout dalam format JSON, keluar dari semua perangkat, atau menghapus akun beserta seluruh riwayat tryout secara permanen kapan saja.
          </p>
          <h2>Pertanyaan atau permintaan bantuan</h2>
          <p>
            Bila ada pertanyaan mengenai data pribadi atau bantuan akses akun, hubungi pengelola lewat <Link href="/kontak">halaman kontak</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
