import { defineConfig, devices } from "@playwright/test";

// Tes berjalan terhadap server yang sudah hidup (lokal: `docker compose up -d` atau `pnpm dev`)
// dengan data yang sudah di-scrape. Override target lewat BASE_URL.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: process.env.BASE_URL ?? "http://127.0.0.1:3000", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
