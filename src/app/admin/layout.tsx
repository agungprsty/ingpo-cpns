import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin ingpo-cpns" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <a className="skip" href="#main">Langsung ke konten</a>
      <header className="nav admin-nav">
        <div className="wrap">
          <Link className="brand" href="/admin">ingpo-cpns <span className="admin-tag">admin</span></Link>
          <Link className="btn btn-ghost" href="/">Lihat situs</Link>
        </div>
      </header>
      <main id="main">{children}</main>
    </>
  );
}
