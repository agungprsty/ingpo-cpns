import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { SITE_URL, SSCASN_URL } from "@/lib/format";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "ingpo-cpns — Cari Formasi CPNS & PPPK 2026 Sesuai Jurusan", template: "%s · ingpo-cpns" },
  description:
    "Cari formasi CPNS dan PPPK 2026 berdasarkan jurusan, instansi, lokasi, dan umur. Data diambil dari SSCASN BKN dan diperbarui otomatis.",
  openGraph: { type: "website", siteName: "ingpo-cpns", locale: "id_ID" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <header className="border-b border-border bg-card">
          <nav className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3 text-sm">
            <Link href="/" className="text-base font-bold tracking-tight">
              ingpo<span className="text-accent">-cpns</span>
            </Link>
            <Link href="/formasi" className="text-muted hover:text-foreground">Cari Formasi</Link>
            <Link href="/tentang" className="text-muted hover:text-foreground">Tentang</Link>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-border text-xs text-muted">
          <div className="mx-auto max-w-5xl space-y-1 px-4 py-6">
            <p>
              <strong>Bukan situs resmi.</strong> Data formasi bersumber dari{" "}
              <a href={SSCASN_URL} className="underline" target="_blank" rel="noopener">SSCASN BKN</a> dan dapat
              berubah sewaktu-waktu. Pendaftaran hanya melalui situs resmi SSCASN, gratis tanpa biaya.
            </p>
            <p>© 2026 ingpo-cpns</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
