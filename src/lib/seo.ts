import type { Metadata } from "next";
import { SITE_URL } from "@/lib/format";

export const SITE_NAME = "antiCPNS";
export const HOME_TITLE = "Cari formasi CPNS 2026 sesuai jurusan | antiCPNS";
export const HOME_DESC = "Cari formasi CPNS 2026 sesuai jurusan, Bantu Pilih formasi, peta persaingan pelamar BKN, jadwal seleksi, dan kalkulator SKD dari data SSCASN.";

// Versi query (?v=2) memaksa WhatsApp, Telegram, Facebook, dan X memuat gambar pratinjau terbaru.
export const OG_IMAGE = {
  url: "/opengraph-image?v=2",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "antiCPNS: formasi SSCASN, Bantu Pilih, peta persaingan pelamar BKN, jadwal, dan SKD CPNS 2026",
};

type PageMeta = {
  title: string | { absolute: string };
  description: string;
  path: string;
  ogUrl?: string;
  index?: boolean;
};

/**
 * Metadata satu halaman: judul, deskripsi, canonical, hreflang id-ID, dan Open Graph sendiri.
 * openGraph di halaman MENGGANTI milik layout (tidak digabung), jadi siteName/locale diulang di sini.
 * Halaman berfilter campuran diberi noindex agar Google tidak mengindeks ribuan variasi URL.
 */
export function pageMeta({ title, description, path, ogUrl, index = true }: PageMeta): Metadata {
  const ogTitle = typeof title === "string" ? `${title} | ${SITE_NAME}` : title.absolute;
  const shareUrl = ogUrl ?? path;
  return {
    title,
    description,
    alternates: { canonical: path, languages: { "id-ID": path } },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "id_ID", title: ogTitle, description, url: shareUrl, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: ogTitle, description, images: [{ url: OG_IMAGE.url, alt: OG_IMAGE.alt }] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export function organizationLd() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: `${SITE_URL}/apple-icon`, width: 180, height: 180 },
    description: "Alat bantu gratis untuk mencari formasi CPNS 2026 sesuai jurusan, membandingkan persaingan pelamar BKN, jadwal seleksi, dan ambang batas SKD.",
  };
}

export function breadcrumbLd(items: [name: string, path: string][]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: path.startsWith("http") ? path : `${SITE_URL}${path}`,
    })),
  };
}

/** JSON untuk <script type="application/ld+json">; `<` di-escape agar data sumber tidak bisa menutup tag script. */
export const ldJson = (data: object) => JSON.stringify(data).replaceAll("<", String.raw`\u003c`);
