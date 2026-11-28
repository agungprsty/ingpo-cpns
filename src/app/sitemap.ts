import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getSitemapEntries } from "@/lib/data";
import { SITE_URL } from "@/lib/format";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // dibaca saat request, bukan saat build (CI tidak punya DB)
  const rows = await getSitemapEntries();
  const pages = ["", "/formasi", "/instansi", "/jadwal", "/skd", "/tentang", "/kontak"];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: (p === "" || p === "/formasi" ? "hourly" : "daily") as "hourly" | "daily" })),
    ...rows.map((f) => ({ url: `${SITE_URL}/formasi/${f.id}`, lastModified: f.lastSeenAt })),
  ];
}
