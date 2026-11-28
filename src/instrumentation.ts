import { PHASE_PRODUCTION_BUILD } from "next/constants";

// Migrasi DB otomatis saat server start, jadi image produksi tidak butuh drizzle-kit
// dan CI tidak butuh akses DB. Dilewati saat `next build`.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) {
    await import("./instrumentation-node");
  }
}
