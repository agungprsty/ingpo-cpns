import Link from "next/link";

export default function NotFound() {
  return (
    <section className="page-head">
      <div className="wrap">
        <h1>Halaman tidak ditemukan</h1>
        <p className="lede-sm">Formasi atau halaman yang kamu cari tidak ada. Formasi mungkin sudah dihapus instansi atau tautannya tidak lengkap.</p>
        <div className="cta-row">
          <Link className="btn btn-primary" href="/formasi">Cari formasi lain</Link>
          <Link className="btn btn-secondary" href="/">Ke beranda</Link>
        </div>
      </div>
    </section>
  );
}
