import { expect, test, type Page } from "@playwright/test";

// SEO: judul, deskripsi, canonical, gambar pratinjau, data terstruktur, sitemap. Cukup di desktop.
test.skip(({ isMobile }) => isMobile, "metadata sama di semua ukuran layar");

const meta = (page: Page) => page.evaluate(() => {
  const get = (sel: string, attr = "content") => document.querySelector(sel)?.getAttribute(attr) ?? null;
  return {
    title: document.title,
    desc: get('meta[name="description"]'),
    canonical: get('link[rel="canonical"]', "href"),
    hreflang: get('link[rel="alternate"][hreflang="id-ID"]', "href"),
    robots: get('meta[name="robots"]'),
    ogTitle: get('meta[property="og:title"]'),
    ogImage: get('meta[property="og:image"]'),
    ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent!)),
  };
});

const STATIC = ["/", "/formasi", "/instansi", "/bantu-pilih", "/jadwal", "/skd", "/funfact", "/tentang", "/kontak"];

test("halaman utama: judul unik berkata kunci, deskripsi pas, canonical, gambar pratinjau, dan JSON-LD", async ({ page }) => {
  const titles = new Set<string>();
  for (const p of STATIC) {
    await page.goto(p);
    await page.waitForLoadState("networkidle");
    const m = await meta(page);
    expect(m.title, p).toMatch(/\| antiCPNS$/);
    if (p !== "/kontak" && p !== "/tentang") expect(m.title, p).toContain("CPNS 2026");
    titles.add(m.title);
    expect(m.desc!.length, `${p}: ${m.desc}`).toBeGreaterThanOrEqual(70);
    expect(m.desc!.length, `${p}: ${m.desc}`).toBeLessThanOrEqual(200);
    expect(new URL(m.canonical!).pathname, p).toBe(p); // domain mengikuti NEXT_PUBLIC_SITE_URL
    expect(new URL(m.hreflang!).pathname, p).toBe(p);
    expect(m.robots ?? "", p).not.toContain("noindex");
    expect(m.ogTitle, p).toBeTruthy();
    expect(m.ogImage, p).toMatch(/\/opengraph-image\?v=\d+$/);
    expect(m.ld.length, `${p} harus punya JSON-LD`).toBeGreaterThan(0);
  }
  expect(titles.size).toBe(STATIC.length);
});

test("halaman jurusan & instansi diindeks dengan canonical sendiri; filter campuran noindex", async ({ page }) => {
  await page.goto("/formasi?pendidikan=S-1+INFORMATIKA&urut=gaji");
  let m = await meta(page);
  expect(m.title).toBe("Formasi CPNS 2026 jurusan S-1 INFORMATIKA | antiCPNS");
  expect(m.desc).toMatch(/^[\d.]+ formasi CPNS 2026 dengan [\d.]+ kursi menerima lulusan S-1 INFORMATIKA\./);
  expect(m.canonical).toMatch(/\/formasi\?pendidikan=S-1\+INFORMATIKA$/); // urut tidak ikut canonical
  expect(m.robots ?? "").not.toContain("noindex");
  await page.goto("/formasi?instansi=Kejaksaan+Republik+Indonesia");
  m = await meta(page);
  expect(m.title).toBe("Formasi CPNS 2026 Kejaksaan Republik Indonesia | antiCPNS");
  expect(m.robots ?? "").not.toContain("noindex");
  for (const q of ["?pendidikan=S-1+INFORMATIKA&umur=25", "?umur=30", "?pendidikan=tidak-ada-jurusan-ini"]) {
    await page.goto("/formasi" + q);
    expect((await meta(page)).robots, q).toBe("noindex, follow");
  }
  await page.goto("/instansi?urut=ketat");
  m = await meta(page);
  expect(new URL(m.canonical!).pathname).toBe("/instansi");
  expect(m.robots).toBe("noindex, follow");
  await page.goto("/bantu-pilih?jurusan=S-1+HUKUM&penempatan=Sumatera");
  m = await meta(page);
  expect(new URL(m.canonical!).pathname).toBe("/bantu-pilih");
  expect(m.robots).toBe("noindex, follow");
});

test("detail formasi: judul berisi jabatan, instansi, CPNS 2026; JobPosting & breadcrumb lengkap", async ({ page }) => {
  await page.goto("/formasi");
  const href = (await page.locator("ol.rows .row a").first().getAttribute("href"))!;
  await page.goto(href);
  const m = await meta(page);
  await expect(page.locator(".specs")).toBeVisible(); // tunggu isi asli, bukan kerangka "Memuat formasi"
  const h1 = (await page.getByRole("heading", { level: 1 }).filter({ hasNotText: "Memuat formasi" }).innerText()).trim();
  expect(m.title).toBe(`${h1} di ${await page.locator(".crumbs li").nth(1).innerText()}, CPNS 2026 | antiCPNS`);
  expect(m.desc).toMatch(/^[\d.]+ kursi CPNS 2026 untuk .+ Cek kecocokan ijazah dan umurmu\.$/);
  expect(m.canonical).toMatch(new RegExp(`${href}$`));
  const g = m.ld[0]["@graph"];
  const job = g.find((x: { "@type": string }) => x["@type"] === "JobPosting");
  expect(job.title).toBe(h1);
  expect(job.validThrough).toBe("2026-12-21T23:59:59+07:00");
  expect(job.directApply).toBe(false);
  expect(job.hiringOrganization.name).toBeTruthy();
  const bc = g.find((x: { "@type": string }) => x["@type"] === "BreadcrumbList");
  expect(bc.itemListElement.map((i: { position: number }) => i.position)).toEqual([1, 2, 3]);
  expect(bc.itemListElement[2].item).toMatch(new RegExp(`${href}$`));
});

test("beranda: FAQ untuk pelamar baru sama dengan data terstruktur dan memakai data situs", async ({ page }) => {
  await page.goto("/");
  const items = page.locator(".faq details");
  await expect(items).toHaveCount(8);
  const ld = (await meta(page)).ld[0]["@graph"];
  expect(ld.find((x: { "@type": string }) => x["@type"] === "Organization").name).toBe("antiCPNS");
  expect(ld.find((x: { "@type": string }) => x["@type"] === "WebSite").name).toBe("antiCPNS");
  expect(ld.find((x: { "@type": string }) => x["@type"] === "Dataset").spatialCoverage.name).toBe("Indonesia");
  const faq = ld.find((x: { "@type": string }) => x["@type"] === "FAQPage").mainEntity as { name: string; acceptedAnswer: { text: string } }[];
  expect(await items.locator("summary").allInnerTexts()).toEqual(faq.map((q) => q.name));
  // jawaban terlihat = jawaban di JSON-LD (tidak boleh beda isi)
  expect(await items.locator(".faq-a p").allTextContents()).toEqual(faq.map((q) => q.acceptedAnswer.text));
  expect(faq[0].acceptedAnswer.text).toContain("27 Nov 2026");
  const total = (await page.locator(".figure .big").textContent())!.trim();
  expect(faq[1].acceptedAnswer.text).toContain(`kursi`);
  expect(faq[1].acceptedAnswer.text).toMatch(/^Saat ini [\d.]+ formasi dengan [\d.]+ kursi/);
  expect(faq[1].acceptedAnswer.text).toContain(`${total} kursi`);
  await items.first().locator("summary").click();
  await expect(items.first().locator(".text-link")).toBeVisible();
});

test("sitemap, robots, llms.txt, manifest, gambar pratinjau, dan ikon", async ({ request }) => {
  const sm = await (await request.get("/sitemap.xml")).text();
  expect(sm).toContain("/formasi?pendidikan=S-1+INFORMATIKA</loc>");
  expect(sm).toMatch(/\/formasi\?instansi=[^<]+<\/loc>/);
  expect(sm).toMatch(/\/formasi\/[0-9a-f-]{36}<\/loc>/);
  expect(sm).toContain("<lastmod>");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain("OAI-SearchBot");
  expect(robots).toContain("PerplexityBot");
  expect(robots).toMatch(/Sitemap: .+\/sitemap\.xml/);
  const llms = await request.get("/llms.txt");
  expect(llms.status()).toBe(200);
  expect(llms.headers()["content-type"]).toContain("text/plain");
  const llmsText = await llms.text();
  expect(llmsText).toContain("# antiCPNS");
  expect(llmsText).toContain("/bantu-pilih");
  expect(llmsText).toContain("KepmenPANRB 674/2026");
  expect(llmsText).toContain("/formasi?instansi=");
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.status()).toBe(200);
  const mf = await manifest.json();
  expect(mf.theme_color).toBe("#1270a0");
  expect(mf.lang).toBe("id");
  for (const [path, type] of [["/opengraph-image", "image/png"], ["/icon", "image/png"], ["/apple-icon", "image/png"]]) {
    const r = await request.get(path);
    expect(r.status(), path).toBe(200);
    expect(r.headers()["content-type"], path).toContain(type);
  }
});
