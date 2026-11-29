import { test } from "node:test";
import assert from "node:assert/strict";
import { adminConfigured, checkCredentials, createLimiter, createToken, SESSION_TTL_MS, verifyToken } from "./auth-core.ts";

const env = { username: "admin", password: "kata-sandi-panjang", secret: "s".repeat(40) };

test("admin nonaktif bila env tidak lengkap atau secret pendek", () => {
  assert.equal(adminConfigured(env), true);
  assert.equal(adminConfigured({ ...env, password: "" }), false);
  assert.equal(adminConfigured({ ...env, secret: "pendek" }), false);
  assert.equal(checkCredentials({ ...env, secret: undefined }, "admin", "kata-sandi-panjang"), false);
});

test("kredensial dicek persis", () => {
  assert.equal(checkCredentials(env, "admin", "kata-sandi-panjang"), true);
  assert.equal(checkCredentials(env, "admin", "kata-sandi-salah"), false);
  assert.equal(checkCredentials(env, "Admin", "kata-sandi-panjang"), false);
  assert.equal(checkCredentials(env, "", ""), false);
});

test("token sesi: sah, kedaluwarsa, dipalsukan, beda secret", () => {
  const now = 1_000_000;
  const t = createToken(env, now);
  assert.equal(verifyToken(env, t, now + 1000), true);
  assert.equal(verifyToken(env, t, now + SESSION_TTL_MS + 1), false);
  const [payload, sig] = t.split(".");
  const forged = Buffer.from(JSON.stringify({ u: "admin", exp: now + 10 * SESSION_TTL_MS })).toString("base64url");
  assert.equal(verifyToken(env, `${forged}.${sig}`, now), false);
  assert.equal(verifyToken({ ...env, secret: "x".repeat(40) }, t, now), false);
  assert.equal(verifyToken({ ...env, username: "lain" }, t, now), false);
  assert.equal(verifyToken(env, payload, now), false);
  assert.equal(verifyToken(env, undefined, now), false);
});

test("pembatas: blokir setelah 5 gagal, buka lagi setelah jendela waktu, reset saat sukses", () => {
  const lim = createLimiter(5, 1000);
  for (let i = 0; i < 5; i++) { assert.equal(lim.blockedFor("ip", i), 0); lim.fail("ip", i); }
  assert.ok(lim.blockedFor("ip", 10) > 0);
  assert.equal(lim.blockedFor("ip-lain", 10), 0);
  assert.equal(lim.blockedFor("ip", 1100), 0);
  lim.fail("ip2", 0); lim.reset("ip2");
  assert.equal(lim.blockedFor("ip2", 1), 0);
});

test("pembatas: kunci lama dibuang saat mencapai batas kapasitas", () => {
  const lim = createLimiter(1, 1000, 2);
  lim.fail("a", 0);
  lim.fail("b", 0);
  assert.ok(lim.blockedFor("a", 10) > 0);
  lim.fail("c", 10); // kapasitas 2 penuh dan belum kedaluwarsa -> kunci tertua ("a") dibuang
  assert.equal(lim.blockedFor("a", 10), 0);
  assert.ok(lim.blockedFor("b", 10) > 0);
  assert.ok(lim.blockedFor("c", 10) > 0);
});
