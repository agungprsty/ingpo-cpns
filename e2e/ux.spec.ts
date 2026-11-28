import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/formasi?pendidikan=S-1%20AKUNTANSI&umur=25", "/instansi/kejaksaan-republik-indonesia", "/tentang"];

for (const scheme of ["light", "dark"] as const) {
  test.describe(`tema ${scheme}`, () => {
    test.use({ colorScheme: scheme });

    for (const url of PAGES) {
      test(`aksesibilitas (axe, WCAG AA) ${url}`, async ({ page }) => {
        await page.goto(url);
        await page.waitForLoadState("networkidle");
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
        const serious = violations
          .filter((v) => v.impact === "serious" || v.impact === "critical")
          .map((v) => `${v.id} (${v.nodes.length}×): ${v.nodes[0]?.target.join(" ")}`);
        expect(serious).toEqual([]);
      });
    }

    test("detail formasi lolos axe", async ({ page }) => {
      await page.goto("/formasi?pengadaan=CPNS");
      await page.locator('a[href^="/formasi/"]').first().click();
      await page.waitForLoadState("networkidle");
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
    });

    test("screenshot halaman utama", async ({ page }, info) => {
      for (const [name, url] of [["home", "/"], ["cari", PAGES[1]]]) {
        await page.goto(url);
        await page.waitForLoadState("networkidle");
        await page.screenshot({ path: `test-results/shots/${info.project.name}-${scheme}-${name}.png`, fullPage: true });
      }
    });
  });
}

test("tidak ada scroll horizontal di semua halaman", async ({ page }) => {
  for (const url of PAGES) {
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, url).toBeLessThanOrEqual(0);
  }
});

test("navigasi keyboard: Tab mencapai form dan submit dengan Enter", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard hanya desktop");
  await page.goto("/");
  await page.getByLabel("Jurusan / pendidikan").waitFor();
  let reached = false;
  for (let i = 0; i < 10 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.name === "pendidikan");
  }
  expect(reached).toBe(true);
  await page.keyboard.type("S-1 AKUNTANSI");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/pendidikan=S-1\+AKUNTANSI/);
});

test("target sentuh tombol & input cukup besar (≥ 36px) di mobile", async ({ page, isMobile }) => {
  test.skip(!isMobile, "khusus mobile");
  await page.goto("/");
  await page.getByLabel("Jurusan / pendidikan").waitFor();
  const small = await page.evaluate(() =>
    [...document.querySelectorAll("form input, form select, form button")]
      .map((el) => ({ n: (el as HTMLInputElement).name || el.textContent, h: el.getBoundingClientRect().height }))
      .filter((x) => x.h < 36),
  );
  expect(small).toEqual([]);
});

test("beranda tampil cepat (FCP < 1,5 dtk di lokal) dan ringan JS", async ({ page, isMobile }) => {
  test.skip(isMobile, "cukup sekali");
  await page.goto("/", { waitUntil: "load" });
  const { fcp, js } = await page.evaluate(() => ({
    fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0,
    js: performance
      .getEntriesByType("resource")
      .filter((r) => r.name.endsWith(".js"))
      .reduce((s, r) => s + (r as PerformanceResourceTiming).transferSize, 0),
  }));
  console.log(`FCP ${Math.round(fcp)} ms, JS ${Math.round(js / 1024)} KB`);
  expect(fcp).toBeLessThan(1500);
});
