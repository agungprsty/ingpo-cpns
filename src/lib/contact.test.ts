import { test } from "node:test";
import assert from "node:assert/strict";
import { validateContact, validateSubscribe } from "./contact.ts";

const ok = { topik: "saran", nama: "Budi", email: "budi@contoh.com", pesan: "Tolong tambahkan filter berdasarkan provinsi penempatan." };

test("isian sah menghasilkan data bersih", () => {
  const r = validateContact({ ...ok, email: "  budi@contoh.com ", formasi: "abc" });
  assert.deepEqual(r.errors, {});
  assert.equal(r.data?.email, "budi@contoh.com");
  assert.equal(r.data?.formasi, null); // tautan formasi hanya disimpan untuk topik koreksi
  assert.equal(validateContact({ ...ok, topik: "koreksi", formasi: "https://x/formasi/1" }).data?.formasi, "https://x/formasi/1");
  assert.equal(validateContact({ ...ok, nama: "  " }).data?.nama, null);
});

test("email dan pesan wajib, dengan batas panjang", () => {
  assert.match(validateContact({ ...ok, email: "" }).errors.email!, /Isi alamat email/);
  assert.match(validateContact({ ...ok, email: "budi@contoh" }).errors.email!, /Format email/);
  assert.match(validateContact({ ...ok, pesan: "pendek" }).errors.pesan!, /terlalu pendek: 6 dari minimal 20/);
  assert.match(validateContact({ ...ok, pesan: "a".repeat(5001) }).errors.pesan!, /terlalu panjang/);
  assert.equal(validateContact({ ...ok, pesan: "pendek" }).data, null);
});

test("topik asing jadi lainnya, isian dipotong ke batas, nilai bukan string aman", () => {
  const r = validateContact({ ...ok, topik: "<script>", nama: "x".repeat(500), formasi: undefined });
  assert.equal(r.values.topik, "lainnya");
  assert.equal(r.values.nama.length, 100);
  assert.equal(validateContact({ topik: 1, email: null, pesan: ["a"] }).data, null);
});

test("langganan email: normalisasi huruf kecil, jurusan opsional, tolak email tak sah", () => {
  assert.deepEqual(validateSubscribe({ email: " Budi@Contoh.COM ", jurusan: "  " }).data, { email: "budi@contoh.com", jurusan: null });
  assert.deepEqual(validateSubscribe({ email: "budi@contoh.com", jurusan: "S1 Teknik Informatika" }).data, { email: "budi@contoh.com", jurusan: "S1 Teknik Informatika" });
  assert.equal(validateSubscribe({ email: "bukan-email" }).data, null);
  assert.match(validateSubscribe({ email: "" }).error, /Isi alamat email/);
});
