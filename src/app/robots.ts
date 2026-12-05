import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/format";

const DISALLOW = ["/api/", "/admin", "/home", "/akun", "/masuk", "/daftar", "/tryout/kerjakan/", "/tryout/hasil/"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: DISALLOW },
      // Izinkan perayap mesin pencari & mesin jawab AI (GEO) mengutip data publik CPNS 2026.
      { userAgent: ["Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "ClaudeBot", "Google-Extended"], allow: "/", disallow: DISALLOW },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
