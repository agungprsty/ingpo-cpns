import { ImageResponse } from "next/og";

// Ikon tab & hasil pencarian Google (kelipatan 48px sesuai panduan Google).
export const size = { width: 48, height: 48 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f766e", color: "#ffffff", borderRadius: 4, fontSize: 26, fontWeight: 700, letterSpacing: -1 }}>aC</div>,
    size,
  );
}
