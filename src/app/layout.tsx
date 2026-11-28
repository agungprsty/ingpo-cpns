import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SITE_URL } from "@/lib/format";
import "./globals.css";

// Huruf geometris buatan studio Jakarta (identitas kota), angka tabular untuk kuota.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "antiCPNS: cari formasi CPNS 2026 sesuai jurusanmu", template: "%s | antiCPNS" },
  description: "Cari formasi CPNS 2026 sesuai jurusan di ijazah dan umurmu. Data dari SSCASN, lengkap dengan jadwal seleksi dan ambang batas SKD.",
  openGraph: { type: "website", siteName: "antiCPNS", locale: "id_ID" },
};

export const viewport: Viewport = { themeColor: "#ffffff" }; // warna bilah browser ponsel

// Sebelum render pertama: tema tersimpan + kelas gerak, supaya tidak berkedip.
const BOOT = `try{if(localStorage.getItem("ingpo-theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}if(matchMedia("(prefers-reduced-motion: no-preference)").matches)document.documentElement.classList.add("motion")`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: atribut tema & kelas gerak diubah skrip BOOT sebelum hidrasi
    <html lang="id" className={jakarta.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
