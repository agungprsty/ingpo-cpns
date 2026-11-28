import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanEvent, deviceOf, formasiIdOf, isBot, searchFilters, visitorId } from "./analytics-core.ts";

test("bot dan perangkat dikenali dari user agent", () => {
  assert.ok(isBot("Googlebot/2.1") && isBot("WhatsApp/2.23") && isBot("curl/8.0") && isBot(""));
  assert.ok(!isBot("Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile Safari/537.36"));
  assert.equal(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)"), "mobile");
  assert.equal(deviceOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "desktop");
});

test("id pengunjung: stabil dalam sehari, berganti esok hari, tidak memuat IP", () => {
  const a = visitorId("2026-11-29", "1.2.3.4", "UA", "rahasia");
  assert.equal(a, visitorId("2026-11-29", "1.2.3.4", "UA", "rahasia"));
  assert.notEqual(a, visitorId("2026-11-30", "1.2.3.4", "UA", "rahasia"));
  assert.notEqual(a, visitorId("2026-11-29", "1.2.3.5", "UA", "rahasia"));
  assert.ok(!a.includes("1.2.3.4") && a.length === 16);
});

test("validasi kiriman: jenis, path internal saja, perujuk dari luar saja, panjang dibatasi", () => {
  assert.deepEqual(cleanEvent({ type: "view", path: "/formasi?pendidikan=S-1", ref: "https://www.google.com/search?q=x" }, "anticpns.web.id"),
    { type: "view", path: "/formasi?pendidikan=S-1", ref: "google.com", target: null, label: null });
  assert.equal(cleanEvent({ type: "view", path: "/", ref: "https://anticpns.web.id/skd" }, "anticpns.web.id")?.ref, null);
  assert.equal(cleanEvent({ type: "view", path: "/", ref: "direct" }, "anticpns.web.id")?.ref, "langsung");
  assert.equal(cleanEvent({ type: "hack", path: "/" }, "x"), null);
  for (const path of ["https://evil.com", "//evil.com", "/admin", "/api/track", 5]) assert.equal(cleanEvent({ type: "view", path }, "x"), null, String(path));
  const c = cleanEvent({ type: "click", path: "/", target: "/formasi", label: "  Cari \n formasi " + "x".repeat(200) }, "x")!;
  assert.equal(c.label!.length, 80);
  assert.ok(c.label!.startsWith("Cari formasi"));
});

test("instansi & jurusan dari path", () => {
  assert.equal(formasiIdOf("/formasi/0f8e2a1c-1111-2222-3333-444455556666"), "0f8e2a1c-1111-2222-3333-444455556666");
  assert.equal(formasiIdOf("/formasi"), null);
  assert.deepEqual(searchFilters("/formasi?instansi=Kejaksaan+Republik+Indonesia&pendidikan=s-1+hukum"), { instansi: "Kejaksaan Republik Indonesia", jurusan: "S-1 HUKUM" });
  assert.deepEqual(searchFilters("/skd?instansi=x"), { instansi: null, jurusan: null });
});
