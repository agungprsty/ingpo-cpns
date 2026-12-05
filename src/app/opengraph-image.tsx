import { ImageResponse } from "next/og";
import { OG_IMAGE } from "@/lib/seo";

// Gambar pratinjau saat tautan dibagikan (WhatsApp, Telegram, X). Statis: dibuat saat build, tanpa DB.
export const alt = OG_IMAGE.alt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "linear-gradient(135deg, #0f3a59 0%, #1270a0 60%, #1981b5 100%)", color: "#ffffff" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 36, fontWeight: 700 }}>
          <div style={{ width: 58, height: 58, borderRadius: 12, background: "#ffffff", color: "#1270a0", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 700 }}>aC</div>
          antiCPNS
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 70, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2 }}>Cari formasi CPNS 2026 sesuai jurusan</div>
          <div style={{ fontSize: 32, color: "#d7ecf8" }}>Formasi SSCASN, peta persaingan pelamar BKN, jadwal seleksi, dan kalkulator SKD</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", height: 8, width: 160, background: "#7dd3fc", borderRadius: 999 }} />
          <div style={{ fontSize: 24, color: "#c6dfef" }}>anticpns.web.id</div>
        </div>
      </div>
    ),
    size,
  );
}
