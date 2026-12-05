import { ImageResponse } from "next/og";

// Ikon saat situs ditambahkan ke layar utama iPhone.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#1270a0", color: "#ffffff", fontSize: 92, fontWeight: 700, letterSpacing: -4 }}>aC</div>,
    size,
  );
}
