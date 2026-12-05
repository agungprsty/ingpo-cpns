import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { SITE_URL } from "@/lib/format";
import { HOME_DESC, HOME_TITLE, OG_IMAGE, SITE_NAME } from "@/lib/seo";
import "./globals.css";

// Tipografi Poppins selaras dengan portal SSCASN, dengan angka tabular untuk kuota dan rasio.
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  category: "education",
  title: { default: HOME_TITLE, template: `%s | ${SITE_NAME}` },
  description: HOME_DESC,
  keywords: [
    "CPNS 2026",
    "formasi CPNS 2026",
    "rekomendasi formasi CPNS 2026",
    "bantu pilih formasi CPNS",
    "penempatan CPNS 2026",
    "SSCASN BKN",
    "pelamar CPNS 2026",
    "rasio persaingan CPNS 2026",
    "jadwal CPNS 2026",
    "ambang batas SKD 2026",
    "kalkulator SKD CPNS",
    "passing grade CPNS 2026",
    "antiCPNS",
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large", "max-video-preview": -1 },
  },
  openGraph: { type: "website", siteName: SITE_NAME, locale: "id_ID", title: HOME_TITLE, description: HOME_DESC, url: "/", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: HOME_TITLE, description: HOME_DESC, images: [{ url: OG_IMAGE.url, alt: OG_IMAGE.alt }] },
  formatDetection: { telephone: false }, // angka kursi/gaji jangan dijadikan tautan telepon di iOS
};

export const viewport: Viewport = { themeColor: "#1270a0" }; // warna bilah browser ponsel selaras biru SSCASN

// Sebelum render pertama: tema tersimpan + kelas gerak, supaya tidak berkedip.
const BOOT = `try{if(localStorage.getItem("ingpo-theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}if(matchMedia("(prefers-reduced-motion: no-preference)").matches)document.documentElement.classList.add("motion")`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: atribut tema & kelas gerak diubah skrip BOOT sebelum hidrasi
    <html lang="id" className={poppins.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
