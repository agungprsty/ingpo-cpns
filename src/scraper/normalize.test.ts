// Jalankan: pnpm test  (node --test, tanpa dependensi tambahan)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { eventsResponseSchema, normalizeRow, plainText, responseSchema, slugify } from "./normalize.ts";

const fixture = JSON.parse(
  readFileSync(new URL("./__fixtures__/spf-sample.json", import.meta.url), "utf8"),
);

test("fixture asli SSCASN lolos validasi dan ternormalisasi", () => {
  const { data } = responseSchema.parse(fixture);
  const rows = data.map(normalizeRow);
  assert.equal(rows.length, 5);

  const [noPend, multiPend] = rows;
  assert.deepEqual(noPend.pendidikan, []);
  assert.equal(noPend.penghasilanMin, null);

  assert.ok(multiPend.pendidikan.length > 1);
  assert.ok(multiPend.pendidikan.every((p) => p === p.trim() && !p.includes("|")));
  assert.equal(typeof multiPend.penghasilanMin, "number");

  assert.ok(rows.some((r) => r.isButuhStr === true));
  assert.ok(rows.every((r) => r.instansiSlug === slugify(r.instansi)));
});

test("eventsResponseSchema memvalidasi daftar event SSCASN", () => {
  assert.equal(
    eventsResponseSchema.safeParse({
      error: false,
      data: [{ event_id: "01a1f6d0-b9de-7098-8ffc-ea929f5ad285", nama_event: "Seleksi CASN Nasional 2026" }],
    }).success,
    true,
  );
  assert.equal(eventsResponseSchema.safeParse({ error: false, data: [] }).success, false);
  assert.equal(eventsResponseSchema.safeParse({ error: true, data: [] }).success, false);
});

test("response error atau bentuk berubah ditolak", () => {
  assert.equal(responseSchema.safeParse({ error: true, data: [] }).success, false);
  assert.equal(responseSchema.safeParse({ error: false, data: [{ id: "x" }] }).success, false);
  assert.equal(responseSchema.safeParse({ error: false }).success, false);
});

test("slugify", () => {
  assert.equal(slugify("Kementerian Hukum"), "kementerian-hukum");
  assert.equal(slugify("Mahkamah Agung RI"), "mahkamah-agung-ri");
  assert.equal(slugify("Kab. Temanggung"), "kab-temanggung");
});

test("plainText membersihkan tag & entitas HTML dari persyaratan", () => {
  assert.equal(plainText("<b>Bukti predikat</b> lulusan &amp; akreditasi&nbsp; A"), "Bukti predikat lulusan & akreditasi A");
  const { data } = responseSchema.parse(fixture);
  assert.ok(data.map(normalizeRow).every((r) => r.persyaratan.every((p) => !/[<>]/.test(p.nama))));
});
