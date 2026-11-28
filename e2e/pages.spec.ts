import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Halaman utama + penanda nav yang diharapkan. Detail formasi diambil dari baris pertama /formasi.
const PAGES: [string, string | null][] = [
  ["/", "/"], ["/formasi", "/formasi"], ["/instansi", "/instansi"], ["/jadwal", "/jadwal"],
  ["/skd", "/skd"], ["/tentang", "/tentang"], ["/kontak", "/kontak"],
];

async function firstDetailPath(page: Page) {
  await page.goto("/formasi");
  return (await page.locator("ol.rows .row a").first().getAttribute("href"))!;
}

test.describe("setiap halaman", () => {
  for (const [path, nav] of PAGES) {
    test(`${path}: konten, nav, footer, tautan, latar`, async ({ page, isMobile }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("h1")).toHaveCount(1);
      const text = await page.locator("body").innerText();
      expect(text).not.toContain("·");
      expect(text).not.toMatch(/pppk/i);
      await expect(page.locator(".site-footer")).toContainText("Bukan situs resmi");
      await expect(page.locator(".site-footer")).toContainText("Dikembangkan oleh bantubuat.web.id");
      if (!isMobile) {
        const cur = await page.locator(".nav-links a[aria-current=page]").evaluateAll((els) => els.map((a) => a.getAttribute("href")));
        expect(cur).toEqual(nav ? [nav] : []);
      }
      // tautan eksternal hanya ke situs resmi atau pengembang
      const ext = await page.locator("a[href^='http']").evaluateAll((els) => els.map((a) => a.getAttribute("href")!));
      for (const h of ext) expect(h).toMatch(/^https:\/\/(([a-z-]+\.)*(bkn|menpan)\.go\.id|bantubuat\.web\.id)/);
      // latar section bergantian (judul halaman boleh menyatu dengan isi pertamanya)
      const seq = await page.evaluate(() => {
        const flat = (el: Element): Element[] => [...el.children].flatMap((c) => (c.matches("script, [aria-busy]") ? [] : c.matches("div:not([class])") ? flat(c) : [c]));
        const bg = (el: Element) => { const c = getComputedStyle(el).backgroundColor; return c === "rgba(0, 0, 0, 0)" ? getComputedStyle(document.body).backgroundColor : c; };
        return flat(document.querySelector("main")!).concat(document.querySelector(".site-footer")!)
          .map((el) => [el.className.split(" ")[0], el.matches(".home-split") ? "dua-kolom" : bg(el)]);
      });
      const allowed = new Set(["page-head>timeline-sec", "page-head>wrap", "page-head>rank-sec"]);
      const clash = seq.filter((x, i) => i > 0 && x[1] === seq[i - 1][1] && !allowed.has(`${seq[i - 1][0]}>${x[0]}`));
      expect(clash, JSON.stringify(seq)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test("tautan internal tidak ada yang rusak", async ({ page, request, isMobile }) => {
    test.skip(isMobile, "cukup sekali");
    const seen = new Set<string>();
    for (const [path] of PAGES) {
      await page.goto(path);
      for (const h of await page.locator("a[href^='/']").evaluateAll((els) => els.map((a) => a.getAttribute("href")!))) seen.add(h.split("#")[0]);
    }
    seen.add(await firstDetailPath(page));
    for (const h of seen) {
      const res = await request.get(h, { maxRedirects: 0 });
      expect([200, 307, 308], h).toContain(res.status());
    }
  });
});

test.describe("aksesibilitas (axe, WCAG AA)", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`semua halaman, tema ${theme}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" }); // ukur warna akhir, bukan di tengah animasi muncul
      if (theme === "dark") await page.addInitScript(() => localStorage.setItem("ingpo-theme", "dark"));
      const paths = [...PAGES.map(([p]) => p), await firstDetailPath(page)];
      for (const p of paths) {
        await page.goto(p);
        await page.waitForLoadState("networkidle");
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
        expect(violations.map((v) => `${p} ${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
      }
    });
  }
});
