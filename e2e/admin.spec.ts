import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Jalankan dengan env admin dimuat:  set -a; . ./.env; set +a; pnpm e2e
const USER = process.env.ADMIN_USERNAME ?? "";
const PASS = process.env.ADMIN_PASSWORD ?? "";
test.skip(!USER || !PASS, "ADMIN_USERNAME/ADMIN_PASSWORD tidak ada di env");

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Username").fill(USER);
  await page.getByLabel("Kata sandi").fill(PASS);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("tanpa sesi: /admin dialihkan ke halaman masuk yang tidak diindeks", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Masuk admin");
  await expect(page).toHaveTitle("Masuk | Admin ingpo-cpns");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  await expect(page.locator(".site-footer")).toHaveCount(0); // layout admin terpisah dari situs publik
});

test("kata sandi salah ditolak dengan pesan umum", async ({ page, isMobile }) => {
  test.skip(isMobile, "cukup sekali, agar tidak memicu pembatas percobaan");
  await page.goto("/admin/login");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Username").fill(USER);
  await page.getByLabel("Kata sandi").fill("salah-" + PASS);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.locator(".admin-login .form-status")).toHaveText("Username atau kata sandi salah.");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("cookie palsu tidak memberi akses", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "ingpo_admin", value: "eyJ1IjoiYWRtaW4iLCJleHAiOjk5OTk5OTk5OTk5OTl9.palsu", url: `${baseURL}/admin` }]);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("masuk, isi dashboard, lalu keluar", async ({ page, context }) => {
  await login(page);
  const cookie = (await context.cookies()).find((c) => c.name === "ingpo_admin")!;
  expect(cookie.httpOnly).toBe(true);
  expect(cookie.path).toBe("/admin");
  await expect(page.locator(".health")).toHaveText(/^(Scraper sehat|Data tertinggal|Scrape terakhir tidak berhasil|Belum ada scrape yang sukses)$/);
  await expect(page.locator(".admin-stats div")).toHaveCount(5);
  await expect(page.locator(".bars .bar-col")).toHaveCount(14);
  expect(await page.locator("#runs-title ~ .table-scroll tbody tr").count()).toBeGreaterThan(0);
  expect(await page.locator("#ins-title ~ .table-scroll tbody tr").count()).toBeGreaterThan(0);
  await expect(page.locator(".quality li").first()).toBeVisible();
  // tooltip grafik muncul saat bar difokus: keyboard atau ketukan di ponsel
  const bar = page.locator(".bars .bar-col").last();
  await bar.focus();
  await expect(bar.locator(".tip")).toHaveCSS("opacity", "1");
  await page.locator(".chart-table summary").click();
  await expect(page.locator(".chart-table tbody tr")).toHaveCount(14);
  // halaman masuk mengalihkan ke dashboard bila sudah masuk
  await page.goto("/admin/login");
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("tombol scrape manual menjalankan scraper dan melaporkan hasil", async ({ page, isMobile }) => {
  // Memanggil SSCASN sungguhan dan membebani DB, jadi hanya jalan bila diminta: E2E_SCRAPE=1
  test.skip(isMobile || !process.env.E2E_SCRAPE, "set E2E_SCRAPE=1 untuk menguji scrape manual");
  test.setTimeout(180_000);
  await login(page);
  await page.getByRole("button", { name: "Jalankan scrape sekarang" }).click();
  await expect(page.locator(".scrape-now .form-status")).toHaveText(/^(Selesai: .+|Gagal: .+|Dibatalkan pengaman: .+)$/, { timeout: 170_000 });
});

test("aksesibilitas & tampilan ponsel halaman admin", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const theme of ["light", "dark"]) {
    if (theme === "dark") await page.evaluate(() => localStorage.setItem("ingpo-theme", "dark"));
    await page.goto("/admin/login");
    await page.waitForLoadState("networkidle");
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations.map((v) => v.id)).toEqual([]);
  }
  await login(page);
  await expect(page).toHaveTitle("Dashboard | Admin ingpo-cpns"); // metadata di-stream setelah redirect
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
