import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getOptions, getSitemapEntries, getStats } from "@/lib/data";
import { SITE_URL } from "@/lib/format";
import { formasiUrl } from "@/lib/url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // dibaca saat request, bukan saat build (CI tidak punya DB)
  const [rows, opts, stats] = await Promise.all([getSitemapEntries(), getOptions(), getStats()]);
  const updated = stats.updatedAt ?? new Date();
  const staticPages: { path: string; freq: "hourly" | "daily" | "weekly"; priority: number }[] = [
    { path: "", freq: "hourly", priority: 1.0 },
    { path: "/formasi", freq: "hourly", priority: 0.9 },
    { path: "/instansi", freq: "hourly", priority: 0.9 },
    { path: "/bantu-pilih", freq: "daily", priority: 0.9 },
    { path: "/jadwal", freq: "daily", priority: 0.8 },
    { path: "/skd", freq: "daily", priority: 0.8 },
    { path: "/funfact", freq: "daily", priority: 0.8 },
    { path: "/tentang", freq: "weekly", priority: 0.5 },
    { path: "/kontak", freq: "weekly", priority: 0.5 },
  ];
  return [
    ...staticPages.map((p) => ({
      url: `${SITE_URL}${p.path}`,
      lastModified: updated,
      changeFrequency: p.freq,
      priority: p.priority,
    })),
    // halaman pendaratan per jurusan dan per instansi: canonical-nya URL ini sendiri (lihat generateMetadata /formasi)
    ...opts.pendidikan.map((o) => ({ url: SITE_URL + formasiUrl({ pendidikan: o.value }), lastModified: updated, changeFrequency: "daily" as const, priority: 0.7 })),
    ...opts.instansi.map((o) => ({ url: SITE_URL + formasiUrl({ instansi: o.value }), lastModified: updated, changeFrequency: "daily" as const, priority: 0.8 })),
    ...rows.map((f) => ({ url: `${SITE_URL}/formasi/${f.id}`, lastModified: f.lastSeenAt, changeFrequency: "daily" as const, priority: 0.6 })),
  ];
}
