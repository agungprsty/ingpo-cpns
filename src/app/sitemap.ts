import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getOptions, getSitemapEntries } from "@/lib/data";
import { SITE_URL } from "@/lib/format";
import { formasiUrl } from "@/lib/url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // dibaca saat request, bukan saat build (CI tidak punya DB)
  const [rows, opts] = await Promise.all([getSitemapEntries(), getOptions()]);
  const pages = ["", "/formasi", "/instansi", "/jadwal", "/skd", "/funfact", "/tentang", "/kontak"];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: (p === "" || p === "/formasi" ? "hourly" : "daily") as "hourly" | "daily" })),
    // halaman pendaratan per jurusan dan per instansi: canonical-nya URL ini sendiri (lihat generateMetadata /formasi)
    ...opts.pendidikan.map((o) => ({ url: SITE_URL + formasiUrl({ pendidikan: o.value }), changeFrequency: "daily" as const })),
    ...opts.instansi.map((o) => ({ url: SITE_URL + formasiUrl({ instansi: o.value }), changeFrequency: "daily" as const })),
    ...rows.map((f) => ({ url: `${SITE_URL}/formasi/${f.id}`, lastModified: f.lastSeenAt })),
  ];
}
