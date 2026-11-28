import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <>
    <SiteHeader />
    <main id="main">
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
    </main>
    <SiteFooter />
    </>
  );
}
