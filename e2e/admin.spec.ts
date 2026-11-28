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
  await expect(page).toHaveTitle("Masuk | Admin antiCPNS");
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

test("masuk: dashboard grafik, menu ke setiap halaman, lalu keluar", async ({ page, context }) => {
  await login(page);
  const cookie = (await context.cookies()).find((c) => c.name === "ingpo_admin")!;
  expect(cookie.httpOnly).toBe(true);
  expect(cookie.path).toBe("/admin");
  // dashboard = halaman depan admin: KPI, dua grafik, tiga daftar teratas
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dashboard");
  await expect(page.locator(".health")).toHaveText(/^(Scraper sehat|Data tertinggal|Scrape terakhir tidak berhasil|Belum ada scrape yang sukses)$/);
  await expect(page.locator(".kpis > div")).toHaveCount(4);
  await expect(page.locator(".range-tabs a[aria-current=page]")).toHaveText("30 hari");
  await expect(page.locator(".chart").nth(0).locator(".bar-col")).toHaveCount(30);
  await expect(page.locator(".chart").nth(1).locator(".bar-col")).toHaveCount(24);
  await expect(page.locator(".stat-block h3")).toHaveText(["Halaman teratas", "Instansi paling ramai dilihat", "Klik teratas"]);
  // tooltip grafik muncul saat bar difokus: keyboard atau ketukan di ponsel
  const bar = page.locator(".chart").first().locator(".bar-col").last();
  await bar.focus();
  await expect(bar.locator(".tip")).toHaveCSS("opacity", "1");
  // rentang waktu
  await page.locator(".range-tabs a", { hasText: "7 hari" }).click();
  await expect(page).toHaveURL(/\/admin\?r=7$/);
  await expect(page.locator(".chart").first().locator(".bar-col")).toHaveCount(7);
  // menu: enam halaman, penanda halaman aktif
  const menu = page.locator(".admin-menu");
  await expect(menu.locator("li a")).toHaveCount(6);
  for (const [label, path, h1] of [["Pengunjung", "/admin/pengunjung", "Pengunjung"], ["Instansi", "/admin/instansi", "Instansi"], ["Klik", "/admin/klik", "Klik"], ["Pesan", "/admin/pesan", "Pesan masuk"], ["Data dan scraper", "/admin/data", "Data dan scraper"]]) {
    await menu.getByRole("link", { name: new RegExp(`^${label}`) }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    await expect(menu.locator("a[aria-current=page]")).toHaveText(new RegExp(`^${label}`));
    await expect(menu.locator("a[aria-current=page]")).toBeInViewport(); // di ponsel menu digeser ke halaman aktif
  }
  // halaman data & scraper memuat isi lama
  await expect(page.locator(".admin-stats div")).toHaveCount(5);
  await expect(page.locator(".bars .bar-col")).toHaveCount(14);
  expect(await page.locator("#runs-title ~ .table-scroll tbody tr").count()).toBeGreaterThan(0);
  expect(await page.locator("#ins-title ~ .table-scroll tbody tr").count()).toBeGreaterThan(0);
  await expect(page.locator(".quality li").first()).toBeVisible();
  await page.locator(".chart-table summary").click();
  await expect(page.locator(".chart-table tbody tr")).toHaveCount(14);
  // halaman masuk mengalihkan ke dashboard bila sudah masuk
  await page.goto("/admin/login");
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  for (const path of ["/admin", "/admin/pengunjung", "/admin/data"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
});

test("analitik: kunjungan, instansi yang dilihat, dan klik tercatat lalu tampil di dashboard", async ({ page, isMobile }) => {
  test.skip(isMobile, "cukup sekali");
  await login(page);
  await page.goto("/admin/instansi?r=7");
  const target = "Kejaksaan Republik Indonesia";
  const countOf = async () => {
    const row = page.locator(".stat-list li", { has: page.getByRole("link", { name: target, exact: true }) }).first();
    return (await row.count()) ? Number((await row.locator(".sl-val b").innerText()).replace(/\D/g, "")) : 0;
  };
  const before = await countOf();
  // kunjungi formasi instansi itu di situs publik (beacon tidak bisa dibaca Playwright, jadi hasilnya dicek di admin)
  await page.goto(`/formasi?instansi=${encodeURIComponent(target)}`);
  await page.waitForLoadState("networkidle");
  const jabatan = (await page.locator("ol.rows .row h3").first().innerText()).trim();
  await page.locator("ol.rows .row a").first().click();
  await expect(page).toHaveURL(/\/formasi\/[0-9a-f-]{36}$/);
  await page.waitForLoadState("networkidle");
  await page.locator(".site-footer").getByRole("link", { name: "Jadwal seleksi" }).click();
  await expect(page).toHaveURL(/\/jadwal$/);
  await page.waitForLoadState("networkidle");
  await expect.poll(async () => { await page.goto("/admin/instansi?r=7"); return countOf(); }, { timeout: 10_000 }).toBeGreaterThan(before);
  await page.goto("/admin/klik?r=7");
  await expect(page.locator(".stat-list li", { hasText: "Jadwal seleksi" }).first()).toContainText("Ke Jadwal");
  // klik kartu formasi dicatat dengan judulnya, bukan seluruh isi kartu
  const esc = jabatan.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await expect(page.locator(".stat-list li .sl-name").filter({ hasText: new RegExp(`^${esc}Ke Detail formasi$`) })).toHaveCount(1);
  await page.goto("/admin?r=7");
  expect(Number((await page.locator(".kpis dd.num").nth(1).innerText()).replace(/\D/g, ""))).toBeGreaterThan(0);
  await expect(page.locator(".stat-block").first().locator(".stat-list li").first()).toBeVisible();
});

test("tombol scrape manual menjalankan scraper dan melaporkan hasil", async ({ page, isMobile }) => {
  // Memanggil SSCASN sungguhan dan membebani DB, jadi hanya jalan bila diminta: E2E_SCRAPE=1
  test.skip(isMobile || !process.env.E2E_SCRAPE, "set E2E_SCRAPE=1 untuk menguji scrape manual");
  test.setTimeout(180_000);
  await login(page);
  await page.goto("/admin/data");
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
  await expect(page).toHaveTitle("Dashboard | Admin antiCPNS"); // metadata di-stream setelah redirect
  for (const [path, title] of [["/admin", "Dashboard"], ["/admin/pengunjung", "Pengunjung"], ["/admin/instansi", "Instansi"], ["/admin/klik", "Klik"], ["/admin/pesan", "Pesan"], ["/admin/data", "Data dan scraper"]]) {
    if (path !== "/admin") await page.goto(path);
    await expect(page).toHaveTitle(`${title} | Admin antiCPNS`);
    await page.waitForLoadState("networkidle");
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations.map((v) => `${path} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("pesan dari formulir kontak masuk ke dashboard dan bisa ditandai selesai", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.8.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });
  const marker = `[e2e] ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await page.goto("/kontak");
  await page.waitForLoadState("networkidle");
  await page.locator(".contact-form .seg label", { hasText: "Lainnya" }).click();
  await page.fill("#k-nama", "Penguji <b>tebal</b>");
  await page.fill("#k-email", "penguji@contoh.com");
  await page.fill("#k-pesan", `${marker} pesan uji dari tes otomatis.\nBaris kedua.`);
  await page.locator("#form-kontak button[type=submit]").click();
  await expect(page.locator("#form-kontak .form-status")).toHaveText(/^Pesan terkirim/);
  await login(page);
  await expect(page.locator(".kpis dd a")).toHaveAttribute("href", "/admin/pesan"); // KPI pesan menuju halaman pesan
  await expect(page.locator(".admin-menu .menu-badge")).toHaveText(/^\d+$/); // ada pesan belum ditangani
  await page.locator(".admin-menu").getByRole("link", { name: /^Pesan/ }).click();
  await expect(page).toHaveURL(/\/admin\/pesan$/);
  const item = page.locator(".inbox li", { hasText: marker });
  await expect(item).toHaveCount(1);
  await expect(item.locator(".new-tag")).toHaveText("Baru");
  await expect(item.locator(".inbox-meta")).toContainText("Penguji <b>tebal</b>, penguji@contoh.com"); // teks, bukan HTML
  await expect(item.locator(".inbox-body")).toContainText("Baris kedua.");
  await expect(item.getByRole("link", { name: "Balas lewat email" })).toHaveAttribute("href", /^mailto:penguji@contoh\.com\?subject=Balasan%20antiCPNS%3A%20Lainnya&body=/);
  await item.getByRole("button", { name: "Tandai selesai" }).click();
  await expect(item).toHaveCount(0); // pindah dari daftar belum ditangani
  await page.locator(".range-tabs").getByRole("link", { name: "Selesai" }).click();
  await expect(page).toHaveURL(/\/admin\/pesan\?status=selesai$/);
  await expect(item.locator(".inbox-meta")).toContainText("Selesai");
  await item.getByRole("button", { name: "Tandai belum ditangani" }).click();
  await expect(item).toHaveCount(0); // kembali ke daftar belum ditangani
  await page.locator(".range-tabs").getByRole("link", { name: /^Belum ditangani/ }).click();
  await expect(item.locator(".new-tag")).toHaveText("Baru");
  await item.getByRole("button", { name: "Tandai selesai" }).click(); // rapikan: jangan menumpuk pesan uji
  await expect(item).toHaveCount(0);
});

test("pembatas pesan kontak: paling banyak 5 pesan per 10 menit dari satu jaringan", async ({ page, isMobile }) => {
  test.skip(isMobile, "cukup sekali");
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.7.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });
  await page.goto("/kontak");
  await page.waitForLoadState("networkidle");
  for (let i = 1; i <= 6; i++) {
    await page.fill("#k-email", "pembatas@contoh.com");
    await page.fill("#k-pesan", `[e2e] uji pembatas pesan ke-${i} dari tes otomatis.`);
    // status "Pesan terkirim" dari kiriman sebelumnya masih tampil, jadi tunggu respons server action yang baru
    await Promise.all([
      page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/kontak"),
      page.locator("#form-kontak button[type=submit]").click(),
    ]);
    const status = page.locator("#form-kontak .form-status");
    if (i <= 5) await expect(status).toHaveText(/^Pesan terkirim/);
    else {
      await expect(status).toHaveText(/^Terlalu banyak pesan dari jaringanmu\. Coba lagi dalam \d+ menit\.$/);
      await expect(page.locator("#k-pesan")).toHaveValue(/ke-6/); // isian tidak hilang saat ditolak
    }
  }
});
