import type { Metadata } from "next";

export const SITE_NAME = "antiCPNS";
export const HOME_TITLE = "Cari formasi CPNS 2026 sesuai jurusan | antiCPNS";
export const HOME_DESC = "Info CPNS 2026: cari formasi sesuai jurusan di ijazah, jadwal pendaftaran dan SKD, ambang batas, dan instansi yang membuka formasi. Data dari SSCASN.";

// openGraph di halaman menimpa gambar dari file konvensi app/opengraph-image, jadi dirujuk eksplisit.
export const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "antiCPNS: cari formasi CPNS 2026 sesuai jurusan" };

type PageMeta = { title: string | { absolute: string }; description: string; path: string; index?: boolean };

/**
 * Metadata satu halaman: judul, deskripsi, canonical, dan Open Graph sendiri.
 * openGraph di halaman MENGGANTI milik layout (tidak digabung), jadi siteName/locale diulang di sini.
 * Halaman berfilter campuran diberi noindex agar Google tidak mengindeks ribuan variasi URL.
 */
export function pageMeta({ title, description, path, index = true }: PageMeta): Metadata {
  const ogTitle = typeof title === "string" ? title : title.absolute;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "id_ID", title: ogTitle, description, url: path, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: ogTitle, description, images: [OG_IMAGE.url] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}

/** JSON untuk <script type="application/ld+json">; `<` di-escape agar data sumber tidak bisa menutup tag script. */
export const ldJson = (data: object) => JSON.stringify(data).replaceAll("<", String.raw`\u003c`);
