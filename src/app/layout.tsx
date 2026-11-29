import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SITE_URL } from "@/lib/format";
import { HOME_DESC, HOME_TITLE, OG_IMAGE, SITE_NAME } from "@/lib/seo";
import "./globals.css";

// Huruf geometris buatan studio Jakarta (identitas kota), angka tabular untuk kuota.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: HOME_TITLE, template: `%s | ${SITE_NAME}` },
  description: HOME_DESC,
  keywords: ["CPNS 2026", "formasi CPNS", "SSCASN", "jadwal CPNS 2026", "ambang batas SKD", "lowongan CPNS", "antiCPNS"],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  robots: { index: true, follow: true },
  openGraph: { type: "website", siteName: SITE_NAME, locale: "id_ID", title: HOME_TITLE, description: HOME_DESC, url: "/", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: HOME_TITLE, description: HOME_DESC, images: [OG_IMAGE.url] },
  formatDetection: { telephone: false }, // angka kursi/gaji jangan dijadikan tautan telepon di iOS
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
