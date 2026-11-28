import { ImageResponse } from "next/og";
import { OG_IMAGE } from "@/lib/seo";

// Gambar pratinjau saat tautan dibagikan (WhatsApp, Telegram, X). Statis: dibuat saat build, tanpa DB.
export const alt = OG_IMAGE.alt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#ffffff", color: "#171a20" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 36, fontWeight: 700 }}>
          <div style={{ width: 56, height: 56, borderRadius: 4, background: "#0f766e", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34 }}>aC</div>
          antiCPNS
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>Cari formasi CPNS 2026 sesuai jurusan</div>
          <div style={{ fontSize: 34, color: "#5c5e62" }}>Formasi, jadwal seleksi, dan ambang batas SKD dari data SSCASN</div>
        </div>
        <div style={{ display: "flex", height: 8, width: 160, background: "#0f766e", borderRadius: 4 }} />
      </div>
    ),
    size,
  );
}
