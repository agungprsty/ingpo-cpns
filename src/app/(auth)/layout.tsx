import Link from "next/link";

/** Layout khusus halaman Masuk dan Daftar: bersih tanpa header dan footer panjang situs publik. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="au-shell">
      <a className="skip" href="#main">Langsung ke formulir</a>
      <header className="au-top">
        <div className="au-top-in">
          <Link className="brand" href="/">antiCPNS</Link>
          <Link className="au-back" href="/">Kembali ke situs</Link>
        </div>
      </header>
      <main id="main" className="au-main">
        {children}
      </main>
      <footer className="au-foot">
        <p>© 2026 antiCPNS</p>
        <nav aria-label="Tautan bantuan">
          <Link href="/privasi">Privasi</Link>
          <Link href="/kontak">Kontak</Link>
        </nav>
      </footer>
    </div>
  );
}
