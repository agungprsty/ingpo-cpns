import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Header Nama User, Standalone Auth, Proxy Isolation & Multi-Page Stisla Home (/home/*)", () => {
  test("header publik tampilkan nama user setelah login, seluruh menu sidebar tetap di dalam /home/*, dan lolos Axe mobile/desktop", async ({ page, isMobile }) => {
    // 1. Tamu melihat tombol "Masuk" di header publik
    await page.goto("/");
    const guestBtn = page.locator("header.nav .nav-akun");
    await expect(guestBtn).toHaveText("Masuk");
    await expect(guestBtn).toHaveAttribute("href", "/masuk");

    // 2. Proxy mengarahkan tamu dari /home, /home/tryout, dan /akun ke /masuk
    await page.goto("/home");
    await expect(page).toHaveURL(/\/masuk\?next=%2Fhome$/);
    await expect(page.getByRole("heading", { name: "Masuk ke akunmu" })).toBeVisible();
    await expect(page.locator("header.nav")).toHaveCount(0);
    await expect(page.locator("footer.site-footer")).toHaveCount(0);

    await page.goto("/home/tryout");
    await expect(page).toHaveURL(/\/masuk\?next=%2Fhome%2Ftryout$/);

    await page.goto("/akun");
    await expect(page).toHaveURL(/\/masuk\?next=%2Fhome$/);

    // 3. /admin/login tetap terisolasi
    await page.goto("/admin/login");
    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByRole("heading", { name: "Masuk admin" })).toBeVisible();

    // 4. Daftar akun uji baru di /daftar
    await page.goto("/daftar");
    await expect(page.getByRole("heading", { name: "Daftar akun peserta" })).toBeVisible();
    const axeDaftar = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(axeDaftar.violations).toEqual([]);

    const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.id`;
    await page.fill("#reg-name", "Agung Uji");
    await page.fill("#reg-email", email);
    await page.fill("#reg-pass", "sandikuat2026");
    await page.fill("#reg-pass2", "sandikuat2026");
    await page.check("#reg-consent");
    await page.getByRole("button", { name: "Daftar dan masuk" }).click();

    // 5. Mendarat di /home: fokus progres, riwayat, dan hasil (tanpa form pengaturan & tanpa daftar paket inline)
    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByRole("heading", { name: "Halo, Agung Uji" })).toBeVisible();
    await expect(page.locator("header.nav")).toHaveCount(0);
    await expect(page.locator("footer.site-footer")).toHaveCount(0);
    await expect(page.locator(".st-stat-card")).toHaveCount(4);
    await expect(page.getByRole("heading", { name: "Progres capaian subtes" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Riwayat dan hasil" })).toBeVisible();
    await expect(page.locator("#u-name")).toHaveCount(0);
    await expect(page.locator("#paket-tryout")).toHaveCount(0);

    // 6. Kembali ke halaman publik "/": header sekarang menampilkan nama user, bukan "Masuk"
    await page.goto("/");
    const userHeaderBtn = page.locator("header.nav .nav-akun.is-user");
    await expect(userHeaderBtn).toBeVisible();
    await expect(userHeaderBtn).toContainText("Agung Uji");
    await expect(userHeaderBtn).toHaveAttribute("href", "/home");
    const pubOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(pubOverflow).toBe(0);

    // 7. Klik nama user di header untuk kembali ke /home, lalu uji seluruh halaman di sidebar
    await userHeaderBtn.click();
    await expect(page).toHaveURL(/\/home$/);

    const openSidebarNav = async (label: string) => {
      if (isMobile) {
        await page.getByRole("button", { name: "Buka menu navigasi" }).click();
        await expect(page.locator(".st-sidebar.is-open")).toBeVisible();
      }
      await page.locator(".st-nav").getByRole("link", { name: label }).click();
    };

    const assertPageClean = async (expectedPath: RegExp) => {
      await expect(page).toHaveURL(expectedPath);
      await expect(page.locator("header.nav")).toBeHidden();
      await expect(page.locator("footer.site-footer")).toBeHidden();
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(ov).toBe(0);
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(axe.violations).toEqual([]);
    };

    // Audit /home (light & dark)
    await assertPageClean(/\/home$/);
    await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    const axeHomeDark = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(axeHomeDark.violations).toEqual([]);
    await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });

    // /home/tryout
    await openSidebarNav("Paket Tryout");
    await assertPageClean(/\/home\/tryout$/);
    await expect(page.getByRole("heading", { name: "Paket Tryout SKD 2026" })).toBeVisible();
    await expect(page.locator('.st-nav a[href="/home/tryout"]')).toHaveAttribute("aria-current", "page");

    // /home/riwayat
    await openSidebarNav("Riwayat dan Hasil");
    await assertPageClean(/\/home\/riwayat$/);
    await expect(page.getByRole("heading", { name: "Riwayat dan Hasil Tryout" })).toBeVisible();
    await expect(page.locator('.st-nav a[href="/home/riwayat"]')).toHaveAttribute("aria-current", "page");

    // /home/kisi-kisi
    await openSidebarNav("Kisi-kisi dan Kalkulator");
    await assertPageClean(/\/home\/kisi-kisi$/);
    await expect(page.getByRole("heading", { name: "Kisi-kisi dan Kalkulator SKD 2026" })).toBeVisible();
    await expect(page.locator(".kisi-card")).toHaveCount(3);
    await expect(page.locator('.st-nav a[href="/home/kisi-kisi"]')).toHaveAttribute("aria-current", "page");

    // /home/pengaturan
    await openSidebarNav("Profil dan Keamanan");
    await assertPageClean(/\/home\/pengaturan$/);
    await expect(page.getByRole("heading", { name: "Profil dan Keamanan Akun" })).toBeVisible();
    await expect(page.locator('.st-nav a[href="/home/pengaturan"]')).toHaveAttribute("aria-current", "page");

    // 8. Ubah profil di /home/pengaturan dan pastikan nama di header publik ikut berubah
    await page.fill("#u-name", "Agung Prasetyo");
    await page.click("#u-jenis");
    await page.getByRole("option", { name: "Diaspora" }).click();
    await page.fill("#u-jurusan", "S-1 Informatika");
    await page.getByRole("button", { name: "Simpan profil" }).click();
    await expect(page.getByRole("status")).toContainText("Profil target berhasil disimpan.");

    await page.goto("/");
    await expect(page.locator("header.nav .nav-akun.is-user")).toContainText("Agung Prasetyo");

    // 9. Walau user sudah login, /admin tetap ditolak (tidak tabrakan dengan admin auth!)
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);

    // 10. Ekspor data JSON
    const expRes = await page.request.get("/api/akun/ekspor");
    expect(expRes.status()).toBe(200);
    const expJson = await expRes.json();
    expect(expJson.profile.email).toBe(email);
    expect(expJson.profile.targetJenis).toBe("DIASPORA");

    // 11. Keluar lalu masuk kembali dengan kata sandi
    await page.goto("/home");
    await expect(page.getByRole("heading", { name: "Halo, Agung Prasetyo" })).toBeVisible();
    await page.getByRole("button", { name: "Keluar", exact: true }).click();
    await expect(page).toHaveURL(/\/masuk$/);
    await page.fill("#login-email", email);
    await page.fill("#login-pass", "sandikuat2026");
    await page.getByRole("button", { name: "Masuk ke ruang belajar" }).click();
    await expect(page).toHaveURL(/\/home$/);

    // 12. Hapus akun uji di /home/pengaturan agar DB tetap bersih
    await page.goto("/home/pengaturan");
    await page.locator(".uh-danger summary").click();
    await page.getByRole("button", { name: "Ya, hapus akun saya sekarang" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("header.nav .nav-akun")).toHaveText("Masuk");
  });
});
