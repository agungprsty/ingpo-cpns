import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getSitemapEntries } from "@/lib/data";
import { SITE_URL } from "@/lib/format";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // dibaca saat request, bukan saat build (CI tidak punya DB)
  const { formasi, instansi } = await getSitemapEntries();
  return [
    { url: SITE_URL, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/formasi`, changeFrequency: "hourly" },
    ...instansi.map((s) => ({ url: `${SITE_URL}/instansi/${s}`, changeFrequency: "daily" as const })),
    ...formasi.map((f) => ({ url: `${SITE_URL}/formasi/${f.id}`, lastModified: f.lastSeenAt })),
  ];
}
