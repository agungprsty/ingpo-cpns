import { ImageResponse } from "next/og";
import { OG_IMAGE } from "@/lib/seo";

// Gambar pratinjau saat tautan dibagikan (WhatsApp, Telegram, X). Statis: dibuat saat build, tanpa DB.
export const alt = OG_IMAGE.alt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const pills = ["Formasi SSCASN", "Bantu Pilih", "Data Pelamar BKN", "Kalkulator SKD"];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 68, background: "linear-gradient(135deg, #0f3a59 0%, #1270a0 58%, #1981b5 100%)", color: "#ffffff" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 36, fontWeight: 700 }}>
            <div style={{ width: 58, height: 58, borderRadius: 12, background: "#ffffff", color: "#1270a0", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 700 }}>aC</div>
            antiCPNS
          </div>
          <div style={{ fontSize: 24, color: "#d7ecf8", fontWeight: 600 }}>CPNS 2026</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 66, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2 }}>Cari formasi &amp; Bantu Pilih CPNS 2026</div>
          <div style={{ fontSize: 30, color: "#d7ecf8", lineHeight: 1.35 }}>Cocokkan jurusan, wilayah penempatan, peta persaingan BKN, jadwal, dan skor SKD</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 12 }}>
            {pills.map((label) => (
              <div key={label} style={{ fontSize: 20, fontWeight: 600, color: "#ffffff", background: "rgba(255,255,255,0.16)", border: "1px solid rgba(255,255,255,0.28)", borderRadius: 999, padding: "8px 18px" }}>
                {label}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 24, color: "#c6dfef", fontWeight: 600 }}>anticpns.web.id</div>
        </div>
      </div>
    ),
    size,
  );
}
