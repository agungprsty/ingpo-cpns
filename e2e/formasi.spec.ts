import { expect, test, type Page } from "@playwright/test";

const count = async (page: Page) => {
  const text = await page.getByText(/formasi ditemukan/).textContent();
  return Number(text!.replace(/\D/g, ""));
};

test("beranda: statistik, form, dan daftar instansi tampil", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Formasi CPNS");
  await expect(page.getByText("formasi", { exact: true })).toBeVisible();
  await expect(page.getByText(/Data diperbarui/)).toBeVisible();
  const instansi = page.locator('a[href^="/instansi/"]');
  expect(await instansi.count()).toBeGreaterThan(0);
  await instansi.first().click();
  await expect(page).toHaveURL(/\/instansi\//);
  await expect(page.getByText(/formasi ditemukan/)).toBeVisible();
});

test("cari jurusan + umur lewat form, hasil cocok dengan filter", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Jurusan / pendidikan").fill("S-1 AKUNTANSI");
  await page.getByLabel("Umur saya").fill("25");
  await page.getByRole("button", { name: "Cari formasi" }).click();

  await expect(page).toHaveURL(/pendidikan=S-1\+AKUNTANSI/);
  await expect(page).toHaveURL(/umur=25/);
  expect(await count(page)).toBeGreaterThan(0);
  // setiap kartu hasil memuat jurusan yang dicari
  const cards = page.locator('a[href^="/formasi/"]');
  for (const t of await cards.allTextContents()) expect(t).toContain("S-1 AKUNTANSI");
  // nilai filter tetap terisi setelah submit
  await expect(page.getByLabel("Jurusan / pendidikan")).toHaveValue("S-1 AKUNTANSI");
});

test("filter umur menyaring formasi (umur 40 untuk S-1 AKUNTANSI → kosong)", async ({ page }) => {
  await page.goto("/formasi?pendidikan=S-1%20AKUNTANSI&umur=40");
  await expect(page.getByText("Tidak ada formasi yang cocok")).toBeVisible();
});

test("kata kunci + filter instansi + reset", async ({ page }) => {
  await page.goto("/formasi?q=jaksa");
  const n = await count(page);
  expect(n).toBeGreaterThan(0);

  await page.getByLabel("Instansi").selectOption({ label: "Kejaksaan Republik Indonesia" });
  await page.getByRole("button", { name: "Cari formasi" }).click();
  await expect(page).toHaveURL(/instansi=kejaksaan-republik-indonesia/);
  const cards = page.locator('a[href^="/formasi/"]');
  for (const t of await cards.allTextContents()) expect(t).toContain("Kejaksaan");

  await page.getByRole("link", { name: "Reset" }).click();
  await expect(page).toHaveURL(/\/formasi$/);
  expect(await count(page)).toBeGreaterThan(n);
});

test("paginasi: halaman 2 berbeda dari halaman 1 dan filter dipertahankan", async ({ page }) => {
  await page.goto("/formasi?pengadaan=PPPK%20Guru");
  const first1 = await page.locator('a[href^="/formasi/"]').first().getAttribute("href");
  await page.getByRole("link", { name: /Berikutnya/ }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page).toHaveURL(/pengadaan=PPPK\+Guru/);
  await expect(page.getByText(/Halaman 2 dari/)).toBeVisible();
  const first2 = await page.locator('a[href^="/formasi/"]').first().getAttribute("href");
  expect(first2).not.toBe(first1);
});

test("detail formasi: info lengkap, link resmi, JSON-LD valid, chip jurusan", async ({ page }) => {
  await page.goto("/formasi?pengadaan=CPNS");
  await page.locator('a[href^="/formasi/"]').first().click();
  await expect(page).toHaveURL(/\/formasi\/[0-9a-f-]{36}$/);

  await expect(page.getByText("Kuota", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kualifikasi pendidikan" })).toBeVisible();
  const sscasn = page.getByRole("link", { name: /Daftar di SSCASN/ });
  await expect(sscasn).toHaveAttribute("href", "https://sscasn.bkn.go.id/daftar-formasi/");
  await expect(sscasn).toHaveAttribute("target", "_blank");

  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(ld["@type"]).toBe("JobPosting");
  expect(ld.title).toBeTruthy();
  expect(ld.hiringOrganization.name).toBeTruthy();

  const chip = page.locator('a[href^="/formasi?pendidikan="]').first();
  const jurusan = (await chip.textContent())!;
  await chip.click();
  await expect(page.getByLabel("Jurusan / pendidikan")).toHaveValue(jurusan);
  expect(await count(page)).toBeGreaterThan(0);
});

test("formasi / instansi tidak dikenal → halaman not found + noindex", async ({ page }) => {
  for (const url of ["/formasi/bukan-uuid", "/formasi/00000000-0000-4000-8000-000000000009", "/instansi/tidak-ada"]) {
    await page.goto(url);
    await expect(page.getByText(/could not be found|tidak ditemukan/i).first()).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  }
});

test("input berbahaya tidak memecah halaman dan tampil ter-escape", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => { errors.push("dialog: " + d.message()); d.dismiss(); });
  for (const q of ["%' OR 1=1 --", "<script>alert(1)</script>", "_", "\\"]) {
    const res = await page.goto(`/formasi?q=${encodeURIComponent(q)}&umur=abc&page=-5`);
    expect(res!.status()).toBe(200);
    await expect(page.getByLabel("Kata kunci")).toHaveValue(q);
  }
  expect(errors).toEqual([]);
});

test.describe("SEO & API", () => {
  test.skip(({ isMobile }) => isMobile, "cukup sekali");

  test("sitemap & robots", async ({ request }) => {
    const sm = await (await request.get("/sitemap.xml")).text();
    expect(sm.match(/\/formasi\/[0-9a-f-]{36}/g)!.length).toBeGreaterThan(100);
    expect(sm).toContain("/instansi/");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /api/");
    expect(robots).toContain("Sitemap:");
  });

  test("endpoint scraper menolak tanpa token / token salah / GET", async ({ request }) => {
    expect((await request.post("/api/internal/scrape")).status()).toBe(401);
    expect((await request.post("/api/internal/scrape", { headers: { authorization: "Bearer salah" } })).status()).toBe(401);
    expect((await request.get("/api/internal/scrape")).status()).toBe(405);
  });
});
