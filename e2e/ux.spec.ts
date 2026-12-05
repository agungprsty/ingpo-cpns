import { expect, test } from "@playwright/test";

const PAGES = ["/", "/formasi", "/instansi", "/jadwal", "/skd", "/tentang", "/kontak"];

test("responsif: tanpa scroll horizontal, tanpa elemen keluar layar, target sentuh >= 44px", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const p of PAGES) {
    await page.goto(p);
    await page.waitForLoadState("networkidle");
    const r = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      out: [...document.querySelectorAll("h1,h2,h3,p,.btn,.chip,.big,dd,li")].filter((e) => e.checkVisibility() && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest(".table-scroll")).map((e) => e.textContent!.trim().slice(0, 30)),
      small: [...document.querySelectorAll("a.btn, button, input:not([type=radio]):not([type=hidden]), select, summary, .seg label, .chip, .fchip, .text-link, .foot-links a, .top-list a")]
        .filter((e) => e.checkVisibility() && !e.closest("[aria-hidden=true]") && e.getBoundingClientRect().height < 44).map((e) => (e.textContent!.trim() || e.id).slice(0, 20)), // aria-hidden: jebakan bot, bukan untuk pengguna
    }));
    expect(r, p).toEqual({ overflow: 0, out: [], small: [] });
  }
});

test("mobile: menu, dan panel filter dilipat setelah diterapkan", async ({ page, isMobile }) => {
  test.skip(!isMobile, "khusus mobile");
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.locator("dialog.menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.menu")).toBeHidden();
  await page.getByRole("button", { name: "Menu" }).click();
  await page.locator("dialog.menu a", { hasText: "SKD" }).click();
  await expect(page).toHaveURL(/\/skd$/);
  await expect(page.locator("dialog.menu")).toBeHidden();
  await page.goto("/formasi");
  // hasil langsung terlihat; filter dibuka lewat tombol
  await expect(page.locator("details.filter-wrap")).not.toHaveAttribute("open", "");
  await expect(page.locator("ol.rows .row").first()).toBeInViewport();
  await page.locator(".filter-sum").click();
  await page.fill("#f-umur", "25");
  await page.getByRole("button", { name: "Terapkan" }).click();
  await expect(page).toHaveURL(/umur=25/);
  await expect(page.locator("details.filter-wrap")).not.toHaveAttribute("open", "");
  await expect(page.locator("#hasil-title")).toBeInViewport();
});

test("desktop: filter selalu terlihat & terbuka (juga bagi pembaca layar), tanpa tombol lipat", async ({ page, isMobile }) => {
  test.skip(isMobile, "khusus desktop");
  await page.goto("/formasi?umur=25");
  await expect(page.locator("details.filter-wrap")).toHaveAttribute("open", "");
  await expect(page.getByRole("combobox", { name: "Jurusan di ijazah" })).toBeVisible();
  await expect(page.locator(".filter-sum")).toBeHidden();
});

test("gerak: konten di layar tidak pernah disembunyikan; bagian bawah muncul saat digulir", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.locator("h1")).toHaveCSS("opacity", "1");
  // elemen yang sudah di layar saat dimuat tidak pernah disembunyikan
  const hiddenInView = await page.evaluate(() => [...document.querySelectorAll(".reveal.pending:not(.in)")].filter((e) => e.getBoundingClientRect().bottom < innerHeight * 0.85).length);
  expect(hiddenInView).toBe(0);
  const below = page.locator(".home-band .reveal").first();
  await below.scrollIntoViewIfNeeded();
  await expect(below).toHaveCSS("opacity", "1");
});

test("keyboard: Tab pertama ke skip link, combobox bisa dipakai tanpa mouse", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard hanya desktop");
  await page.goto("/");
  await page.waitForLoadState("networkidle"); // tunggu hidrasi sebelum mengetik
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip")).toBeFocused();
  await page.locator("#f-pend").focus();
  await page.keyboard.type("hukum");
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#f-pend")).toHaveAttribute("aria-activedescendant", "f-pend-list-0");
  await page.keyboard.press("Enter");
  await expect(page.locator("#f-pend")).toHaveValue(/HUKUM/);
  await expect(page.locator("#f-pend")).toHaveAttribute("aria-expanded", "false");
});

test.describe("mobile first (360x740, Android umum)", () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });

  test("aksi utama terlihat di layar pertama, alat keputusan di atas, teks terbaca", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const btn = await page.getByRole("button", { name: "Cari formasi" }).boundingBox();
    expect(btn!.y + btn!.height).toBeLessThanOrEqual(740);
    await page.goto("/formasi");
    await expect(page.locator("ol.rows .row").first()).toBeInViewport();
    await page.locator("ol.rows .row a").first().click();
    const check = await page.locator(".check").boundingBox();
    const firstBlock = await page.locator(".detail-body .block").first().boundingBox();
    expect(check!.y).toBeLessThan(firstBlock!.y);
    for (const p of ["/", "/formasi", "/instansi", "/jadwal", "/skd", "/tentang", "/kontak"]) {
      await page.goto(p);
      await page.waitForLoadState("networkidle");
      const tiny = await page.evaluate(() => [...document.querySelectorAll("body *")]
        .filter((el) => !el.classList.contains("status") && el.checkVisibility() && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(el).fontSize) < 13)
        .map((el) => `${el.tagName}.${el.className} ${getComputedStyle(el).fontSize}`));
      expect(tiny, p).toEqual([]);
    }
  });

  test("tabel SKD bertumpuk tanpa geser ke samping", async ({ page }) => {
    await page.goto("/skd");
    const scroll = await page.locator(".table-scroll").evaluateAll((els) => els.map((t) => t.scrollWidth - t.clientWidth));
    expect(scroll.every((d) => d <= 0)).toBe(true);
    await expect(page.locator(".rules-table td[data-label='Syarat']").first()).toBeVisible();
  });
});

test("teks antarmuka tanpa keterangan dalam kurung (data resmi SSCASN dikecualikan)", async ({ page, isMobile }) => {
  test.skip(isMobile, "cukup sekali");
  const DATA = ".row, .doc-list, .jurusan-text, .freq, .top-list, .quick, .cb-list, .crumbs, h1, .loc, .rank-list, select, .seg";
  for (const p of ["/", "/formasi", "/instansi", "/jadwal", "/skd", "/tentang", "/kontak"]) {
    await page.goto(p);
    await page.waitForLoadState("networkidle");
    // baca teks yang benar-benar tampil, dengan bagian berisi data resmi disembunyikan sementara
    const text = await page.evaluate((sel) => {
      const st = document.createElement("style");
      st.textContent = `${sel} { display: none !important; }`;
      document.head.append(st);
      const t = document.body.innerText;
      st.remove();
      return t;
    }, DATA);
    expect(text.match(/\([^)]*\)/g) ?? [], p).toEqual([]);
  }
});

test("ponsel: baris hasil ringkas", async ({ page, isMobile }) => {
  test.skip(!isMobile, "khusus ponsel");
  await page.goto("/formasi");
  const heights = await page.locator("ol.rows .row").evaluateAll((els) => els.slice(0, 10).map((e) => e.getBoundingClientRect().height));
  const avg = heights.reduce((a, b) => a + b, 0) / heights.length;
  expect(avg).toBeLessThan(120);
  await expect(page.locator("ol.rows .row .meta + .meta").first()).toBeHidden(); // baris lokasi disembunyikan di ponsel
});

test("pindah halaman lewat menu selalu mulai dari atas", async ({ page, isMobile }) => {
  test.skip(isMobile, "nav desktop; di ponsel menu ada di dialog");
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  for (const to of ["/formasi", "/instansi", "/jadwal", "/skd", "/"]) {
    await page.locator(`.nav-links a[href="${to}"]`).click();
    await page.waitForURL((u) => u.pathname === to);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(400); // biarkan scroll halus (jika ada) selesai
    expect(await page.evaluate(() => scrollY), to).toBe(0);
  }
});

test("desktop: judul dan isi sejajar satu tepi kiri, sel tabel sebaris", async ({ page, isMobile }) => {
  test.skip(isMobile, "tata letak desktop");
  for (const p of ["/skd", "/tentang"]) {
    await page.goto(p);
    await page.waitForLoadState("networkidle");
    const lefts = await page.evaluate(() => [...document.querySelectorAll("main .wrap > :is(h1, h2, .lede-sm, .table-scroll, aside), main .prose > *")]
      .filter((e) => e.checkVisibility()).map((e) => Math.round(e.getBoundingClientRect().left)));
    expect(new Set(lefts).size, `${p}: ${lefts.join(",")}`).toBe(1);
  }
  // beranda: daftar pertanyaan umum selebar container, sama seperti section lain
  await page.goto("/");
  const faq = await page.evaluate(() => [".faq-sec .wrap", ".faq", ".home-band .wrap"].map((sel) => { const r = document.querySelector(sel)!.getBoundingClientRect(); return `${Math.round(r.left)}-${Math.round(r.right)}`; }));
  expect(new Set(faq).size, faq.join(" ")).toBe(1);
  // baris pertama tiap tabel di /skd: teks semua sel berada di garis dasar yang sama
  await page.goto("/skd");
  const spread = await page.evaluate(() => [...document.querySelectorAll(".rules-table tbody tr:first-child")].map((tr) => {
    // dasar baris teks pertama tiap sel (tautan 44px pun harus sebaris dengan teks biasa)
    const bottoms = [...(tr as HTMLTableRowElement).cells].map((td) => {
      const n = document.createTreeWalker(td, NodeFilter.SHOW_TEXT, { acceptNode: (t) => (t.textContent!.trim() ? 1 : 3) }).nextNode()!;
      const r = document.createRange(); r.selectNodeContents(n); return r.getClientRects()[0].bottom;
    });
    return Math.round(Math.max(...bottoms) - Math.min(...bottoms));
  }));
  for (const s of spread) expect(s).toBeLessThanOrEqual(3);
});
