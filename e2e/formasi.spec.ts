import { expect, test, type Page } from "@playwright/test";

const counts = async (page: Page) => {
  const t = (await page.locator(".results-tools p.muted").textContent())!;
  const [formasi, kursi] = t.split(",").map((s) => Number(s.replace(/\D/g, "")));
  return { formasi, kursi };
};
const openFilters = async (page: Page) => {
  const d = page.locator("details.filter-wrap");
  // >= 1024px: summary disembunyikan CSS dan details dibuka saat hidrasi, jadi cukup tunggu atribut open
  if (page.viewportSize()!.width < 1024 && !(await d.evaluate((el) => (el as HTMLDetailsElement).open))) await page.locator(".filter-sum").click();
  await expect(d).toHaveAttribute("open", "");
};
const pickOption = async (page: Page, input: string, text: string, option: RegExp) => {
  await page.fill(input, text);
  await page.locator(`${input}-list [role=option]`, { hasText: option }).first().click();
};

test("beranda: angka, jadwal, instansi teratas, lalu cari ke halaman hasil", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".site-header .brand, header .brand").first()).toHaveText("antiCPNS");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cari formasi CPNS 2026 sesuai jurusanmu");
  await expect(page).toHaveTitle("Cari formasi CPNS 2026 sesuai jurusan | antiCPNS");
  await expect(page.locator(".site-footer")).toContainText("© 2026 antiCPNS");
  const total = Number((await page.locator(".figure .big").textContent())!.replace(/\D/g, ""));
  expect(total).toBeGreaterThan(0);
  await expect(page.locator(".mini-road li")).toHaveCount(5);
  await expect(page.locator(".top-list a")).toHaveCount(3);
  await expect(page.locator(".quick .chip")).toHaveCount(6);
  await expect(page.locator(".progress-wrap")).toHaveCount(0);
  await expect(page.locator("#f-pend")).toHaveAttribute("placeholder", "Ketik jurusanmu di sini");
  await expect(page.locator(".search label[for=f-pend]")).toHaveCSS("width", "1px"); // label tak terlihat
  await expect(page.getByRole("combobox", { name: "Jurusan di ijazah" })).toBeVisible(); // tapi tetap jadi nama aksesibel
  await expect(page.locator(".search #f-umur")).toHaveCount(0); // umur hanya di filter halaman hasil
  await pickOption(page, "#f-pend", "informatika", /^S-1 INFORMATIKA/);
  await page.getByRole("button", { name: "Cari formasi" }).click();
  await expect(page).toHaveURL(/\/formasi\?pendidikan=S-1\+INFORMATIKA$/);
  await expect(page.locator(".filters .fchip")).toHaveCount(1);
  const c = await counts(page);
  expect(c.formasi).toBeGreaterThan(0);
  for (const t of await page.locator("ol.rows .row").allInnerTexts()) expect(t).toMatch(/kursi/);
});

test("pencarian: chip, jenis, reset, urutan, dan URL selalu sinkron", async ({ page }) => {
  await page.goto("/formasi?pendidikan=S-1+INFORMATIKA&umur=25");
  const base = await counts(page);
  await page.locator(".fchip", { hasText: "Umur" }).click();
  await expect(page).not.toHaveURL(/umur=/);
  await expect(page.locator(".filters .fchip")).toHaveCount(1);
  expect((await counts(page)).formasi).toBeGreaterThanOrEqual(base.formasi);
  await openFilters(page);
  await expect(page.locator("#f-umur")).toHaveValue("");
  await page.locator(".seg label", { hasText: "Lulusan terbaik" }).click();
  await expect(page).toHaveURL(/jenis=LULUSAN\+TERBAIK/);
  const lt = await counts(page);
  expect(lt.formasi).toBeLessThanOrEqual(base.formasi + 50);
  for (const t of await page.locator("ol.rows .row .lt").allInnerTexts()) expect(t).toBe("Lulusan terbaik");
  await page.getByRole("link", { name: "Reset filter" }).click();
  await expect(page).toHaveURL(/\/formasi$/);
  await expect(page.locator("#hasil-title")).toHaveText("Semua formasi");
  await expect(page.locator(".filters .fchip")).toHaveCount(0);
  const all = await counts(page);
  expect(all.formasi).toBeGreaterThan(lt.formasi);
  await page.selectOption("#f-urut", "gaji");
  await expect(page).toHaveURL(/urut=gaji/);
  const pays = await page.locator("ol.rows .row .tags span", { hasText: /^Rp/ }).allInnerTexts();
  const top = (s: string) => Number(s.match(/[–-]([\d,]+) jt/)?.[1].replace(",", ".") ?? s.match(/Rp([\d,]+)/)![1].replace(",", "."));
  expect(top(pays[0])).toBeGreaterThanOrEqual(top(pays[pays.length - 1]));
});

test("pencarian: instansi strict, tampilkan lagi, status kosong", async ({ page }) => {
  await page.goto("/formasi");
  const all = await counts(page);
  await openFilters(page);
  await page.fill("#f-ins", "tidak ada instansi seperti ini");
  await page.locator("#f-umur").click();
  await expect(page.locator("#f-ins")).toHaveValue("");
  await pickOption(page, "#f-ins", "kejak", /Kejaksaan/);
  await expect(page).toHaveURL(/instansi=Kejaksaan/);
  const kej = await counts(page);
  expect(kej.formasi).toBeLessThan(all.formasi);
  for (const t of await page.locator("ol.rows .row .meta").first().allInnerTexts()) expect(t).toContain("Kejaksaan");
  await page.goto("/formasi");
  const before = await page.locator("ol.rows .row").count();
  await page.getByRole("link", { name: /^Tampilkan \d+ lagi/ }).click();
  await expect(page).toHaveURL(/n=40/);
  expect(await page.locator("ol.rows .row").count()).toBeGreaterThan(before);
  await page.goto("/formasi?pendidikan=S-1+INFORMATIKA&umur=60");
  await expect(page.locator(".state h3")).toHaveText("Belum ada formasi yang cocok");
  await page.getByRole("link", { name: "Cari tanpa filter umur" }).click();
  await expect(page).not.toHaveURL(/umur=/);
});

test("detail: data, cek kecocokan dari pencarian terakhir, kembali ke hasil", async ({ page }) => {
  await page.goto("/formasi?pendidikan=S-1+INFORMATIKA&umur=25");
  const jab = await page.locator("ol.rows .row h3").first().textContent();
  await page.locator("ol.rows .row a").first().click();
  await expect(page).toHaveURL(/\/formasi\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(jab!);
  await expect(page.getByRole("link", { name: "Kembali ke hasil" })).toHaveAttribute("href", "/formasi?pendidikan=S-1+INFORMATIKA&umur=25");
  await expect(page.locator(".verdicts")).toContainText("Umur 25 tahun memenuhi");
  await expect(page.locator(".verdicts")).toContainText("Jurusanmu tercantum");
  await page.fill("#c-umur", "60");
  await expect(page.locator(".verdict.no")).toContainText("Umur 60 tahun tidak memenuhi");
  await expect(page.locator(".doc-list li").first()).not.toContainText("<");
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(ld["@graph"].map((x: { "@type": string }) => x["@type"])).toEqual(["JobPosting", "BreadcrumbList"]);
  // jurusan diterima: teks biasa dipisah koma, tanpa chip
  await expect(page.locator(".block .chip")).toHaveCount(0);
  await expect(page.locator(".jurusan-text")).toContainText("S-1 INFORMATIKA");
});

test("detail lulusan terbaik: label, ambang 311/85, peringatan cumlaude, tautan kalkulator", async ({ page }) => {
  await page.goto("/formasi?jenis=LULUSAN+TERBAIK");
  await page.locator("ol.rows .row a").first().click();
  await expect(page.locator(".jenis-tag")).toHaveText("Formasi lulusan terbaik");
  await expect(page.locator(".rule-box b")).toHaveText("Minimal Total 311 dan TIU 85");
  await expect(page.locator(".verdicts")).toContainText("Khusus lulusan cumlaude");
  await page.getByRole("link", { name: "Hitung nilai tryout-mu" }).click();
  await expect(page.locator(".calc input[value='LULUSAN TERBAIK']")).toBeChecked();
});

test("formasi tidak dikenal dan rute instansi lama", async ({ page }) => {
  await page.goto("/formasi/bukan-uuid");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Halaman tidak ditemukan");
  await page.goto("/instansi/kejaksaan-republik-indonesia");
  await expect(page).toHaveURL(/\/formasi\?instansi=Kejaksaan\+Republik\+Indonesia/);
});

test("instansi, jadwal, SKD, tentang menampilkan data", async ({ page }) => {
  await page.goto("/instansi");
  // satu daftar peringkat: urut 1..n sesuai jumlah di judul, kursi menurun, tiap baris ke daftar formasinya
  const n = Number((await page.locator(".page-head .lede-sm").innerText()).match(/^(\d+) instansi/)![1]);
  await expect(page.locator(".rank-list li")).toHaveCount(n);
  await expect(page.locator(".panel, .inst-card")).toHaveCount(0);
  expect(await page.locator(".rank-list .rk").allInnerTexts()).toEqual(Array.from({ length: n }, (_, i) => String(i + 1)));
  const kursi = (await page.locator(".rank-list .rk-kursi b").allInnerTexts()).map((t) => Number(t.replace(/\./g, "")));
  expect(kursi).toEqual([...kursi].sort((a, b) => b - a));
  const share = (await page.locator(".rank-list .rk-pct").allTextContents()).map((t) => Number(t.split("%")[0].replace(",", ".")));
  expect(Math.abs(share.reduce((x, y) => x + y, 0) - 100)).toBeLessThan(1);
  await expect(page.locator(".rank-list .rk-gaji").first()).toHaveText(/(Rp.+|Tidak dicantumkan)$/);
  await expect(page.locator(".rank-list a").first()).toHaveAttribute("href", /^\/formasi\?instansi=/);
  await expect(page.locator(".new-note")).toHaveCount(0); // catatan ringkasan dihapus; label Baru di daftar tetap
  await page.goto("/jadwal");
  await expect(page.locator(".road-list .phase")).toHaveCount(5);
  await expect(page.locator(".road-now")).toHaveText(/^(Sekarang|Berikutnya): .+\./);
  expect(await page.locator(".freq li").count()).toBeGreaterThan(3);
  await expect(page.locator(".freq li").first()).not.toContainText("<");
  await page.goto("/skd");
  await expect(page.locator(".rules-table a").first()).toHaveText(/^\d[\d.]* formasi, [\d.]+ kursi$/);
  await page.goto("/tentang");
  await expect(page.locator(".prose")).toContainText(/\d[\d.]* formasi dan [\d.]+ kursi dari \d+ instansi/);
});

test("SKD: pengumuman tryout gratis segera hadir dengan aksi yang berfungsi", async ({ page }) => {
  await page.goto("/skd");
  const soon = page.locator(".soon");
  await expect(soon).toContainText("Segera hadir");
  await expect(soon).toContainText("Tryout SKD gratis");
  await soon.getByRole("link", { name: "Kabari saya lewat email" }).click();
  await expect(page).toHaveURL(/#sub-foot$/);
  await expect(page.locator("#sub-foot-email")).toBeInViewport();
});

test("kalkulator SKD", async ({ page }) => {
  await page.goto("/skd");
  const fill = async (twk: string, tiu: string, tkp: string) => { await page.fill("#c-twk", twk); await page.fill("#c-tiu", tiu); await page.fill("#c-tkp", tkp); };
  await fill("65", "80", "166");
  await expect(page.locator(".calc-result .verdict-big")).toHaveText("Lolos ambang batas");
  await fill("60", "80", "170");
  await expect(page.locator(".calc-result")).toContainText("TWK 60 belum lolos");
  await expect(page.locator(".calc-result")).toContainText("kurang 5 poin");
  await page.locator(".calc .seg label", { hasText: "Lulusan terbaik" }).click();
  await fill("100", "80", "200");
  await expect(page.locator(".calc-result")).toContainText("TIU 80 belum lolos");
  await page.fill("#c-twk", "63");
  await expect(page.locator("#e-twk")).toHaveText("Harus kelipatan 5, karena tiap jawaban benar bernilai 5.");
  await expect(page.locator("#c-twk")).toHaveAttribute("aria-invalid", "true");
});

test("formulir langganan & kontak: validasi, langganan tersimpan, pesan kontak terkirim", async ({ page, baseURL }) => {
  // IP acak per tes agar pembatas 5 pesan per 10 menit tidak terpicu saat tes diulang (di produksi Caddy menimpa header ini)
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });
  const external: string[] = [];
  page.on("request", (r) => { if (r.method() === "POST" && new URL(r.url()).origin !== new URL(baseURL!).origin) external.push(r.url()); });
  await page.goto("/");
  await page.fill("#sub-foot-email", "bukan-email");
  await page.locator("#sub-foot button[type=submit]").click();
  await expect(page.locator("#sub-foot-err")).toHaveText("Format email belum benar, contoh: nama@gmail.com.");
  await page.fill("#sub-foot-email", "nama@gmail.com");
  await page.locator("#sub-foot button[type=submit]").click();
  await expect(page.locator("#sub-foot .form-status")).toHaveText("Terima kasih, emailmu sudah terdaftar untuk kabar CPNS.");
  await expect(page.locator("#sub-foot-email")).toHaveValue("");
  await page.goto("/kontak");
  await expect(page.locator(".routes li")).toHaveCount(4);
  await expect(page.locator(".routes a").first()).toHaveAttribute("href", "https://helpdesk-sscasn.bkn.go.id");
  await page.locator("#form-kontak button[type=submit]").click();
  await expect(page.locator("#k-email-err")).toHaveText("Isi alamat email.");
  await expect(page.locator("#k-pesan-err")).toContainText("Pesan terlalu pendek");
  await page.locator(".contact-form .seg label", { hasText: "Saran" }).click();
  await expect(page.locator("#k-link")).toHaveCount(0);
  await page.fill("#k-email", "nama@gmail.com");
  await page.fill("#k-pesan", "Data kuota formasi ini berbeda dengan SSCASN.");
  await page.locator("#form-kontak button[type=submit]").click();
  await expect(page.locator("#form-kontak .form-status")).toHaveText("Pesan terkirim. Terima kasih, balasan akan dikirim ke emailmu.");
  await expect(page.locator("#k-pesan")).toHaveValue(""); // form dikosongkan setelah terkirim
  expect(external).toEqual([]); // tidak ada data yang dikirim ke pihak ketiga
});

test("tema gelap tersimpan dan terbawa antar halaman", async ({ page, isMobile }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  if (isMobile) {
    await expect(page.locator(".theme-head")).toBeHidden(); // di ponsel tombol tema ada di menu
    await page.getByRole("button", { name: "Menu" }).click();
  }
  await page.getByRole("button", { name: "Ganti ke tema gelap" }).click();
  await page.goto("/skd");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("button", { name: "Ganti ke tema terang" })).toBeVisible();
});
