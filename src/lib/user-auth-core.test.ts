import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanDisplayName,
  computeSessionExpiry,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  isSessionValid,
  nextSlidingExpiry,
  safeNextPath,
  USER_SESSION_MAX_MS,
  USER_SESSION_TTL_MS,
  validateLoginInput,
  validateRegisterInput,
  verifyPassword,
} from "./user-auth-core.ts";

test("hashPassword dan verifyPassword memakai scrypt secara benar", async () => {
  const hash = await hashPassword("sandi-rahasia-2026");
  assert.ok(hash.startsWith("scrypt$32768$8$1$"));
  assert.equal(await verifyPassword("sandi-rahasia-2026", hash), true);
  assert.equal(await verifyPassword("sandi-salah", hash), false);
  assert.equal(await verifyPassword("sandi-rahasia-2026", "rusak$1$2"), false);
});

test("validasi daftar dan masuk menolak input tidak sah", () => {
  assert.equal(validateRegisterInput({ email: "bukan-email", password: "password1", passwordConfirm: "password1", consent: true }).ok, false);
  assert.equal(validateRegisterInput({ email: "a@b.id", password: "pendek", passwordConfirm: "pendek", consent: true }).ok, false);
  assert.equal(validateRegisterInput({ email: "a@b.id", password: "password1", passwordConfirm: "beda1234", consent: true }).ok, false);
  assert.equal(validateRegisterInput({ email: "a@b.id", password: "password1", passwordConfirm: "password1", consent: false }).ok, false);

  const ok = validateRegisterInput({
    email: "  Budi@Example.ID ",
    password: "password1",
    passwordConfirm: "password1",
    displayName: "  Budi   Santoso ",
    consent: true,
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.data.email, "budi@example.id");
    assert.equal(ok.data.displayName, "Budi Santoso");
  }

  assert.equal(cleanDisplayName("", "agung.prasetyo@utdi.ac.id"), "agung prasetyo");
  assert.equal(validateLoginInput({ email: "a@b.id", password: "" }).ok, false);
  assert.equal(validateLoginInput({ email: "a@b.id", password: "x" }).ok, true);
});

test("token sesi, sliding renewal, dan batas absolut 180 hari", () => {
  const tok = generateSessionToken();
  assert.ok(tok.length >= 40);
  const h1 = hashSessionToken(tok);
  const h2 = hashSessionToken(tok);
  assert.equal(h1, h2);
  assert.equal(h1.length, 64);

  const t0 = Date.parse("2026-12-05T00:00:00Z");
  const created = new Date(t0);
  const exp = computeSessionExpiry(t0);
  assert.equal(isSessionValid(created, exp, t0 + 1000), true);
  assert.equal(nextSlidingExpiry(created, exp, t0 + 1000), null); // sisa masih > 15 hari

  // Hari ke-20 (sisa 10 hari < 15 hari): wajib perpanjang
  const day20 = t0 + 20 * 864e5;
  const renewed = nextSlidingExpiry(created, exp, day20);
  assert.ok(renewed);
  assert.equal(renewed!.getTime(), day20 + USER_SESSION_TTL_MS);

  // Lewat batas absolut 180 hari: tidak valid walau expiresAt masih panjang
  const afterMax = t0 + USER_SESSION_MAX_MS + 1000;
  assert.equal(isSessionValid(created, new Date(afterMax + 864e5), afterMax), false);
});

test("safeNextPath menolak URL luar, /admin, dan loop /masuk", () => {
  assert.equal(safeNextPath("/tryout/paket-1"), "/tryout/paket-1");
  assert.equal(safeNextPath("/home?tab=riwayat"), "/home?tab=riwayat");
  assert.equal(safeNextPath("https://evil.com"), "/home");
  assert.equal(safeNextPath("//evil.com/x"), "/home");
  assert.equal(safeNextPath("/admin"), "/home");
  assert.equal(safeNextPath("/admin/pesan"), "/home");
  assert.equal(safeNextPath("/masuk?next=/home"), "/home");
  assert.equal(safeNextPath("/daftar"), "/home");
});
