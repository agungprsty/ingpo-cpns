import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateSkd, phaseStatus, PHASES, regStatus, scheduleSummary, SKD_KISI_2026 } from "./cpns.ts";

test("SKD umum: ketiga subtes wajib lolos", () => {
  assert.equal(evaluateSkd("UMUM", { twk: 65, tiu: 80, tkp: 166 }).pass, true);
  const r = evaluateSkd("UMUM", { twk: 60, tiu: 90, tkp: 200 });
  assert.equal(r.pass, false);
  assert.deepEqual(r.checks.filter((c) => !c.ok).map((c) => c.label), ["TWK"]);
});

test("SKD lulusan terbaik, diaspora, dan khusus: total dan TIU", () => {
  assert.equal(evaluateSkd("LULUSAN TERBAIK", { twk: 50, tiu: 85, tkp: 176 }).pass, true); // total 311
  assert.equal(evaluateSkd("LULUSAN TERBAIK", { twk: 100, tiu: 80, tkp: 200 }).pass, false); // TIU < 85
  assert.equal(evaluateSkd("DIASPORA", { twk: 50, tiu: 85, tkp: 176 }).pass, true); // total 311
  assert.equal(evaluateSkd("DIASPORA", { twk: 100, tiu: 80, tkp: 200 }).pass, false); // TIU < 85
  assert.equal(evaluateSkd("PUTRA/PUTRI PAPUA", { twk: 100, tiu: 60, tkp: 126 }).pass, true); // total 286
});

test("kisi-kisi resmi SKD 2026: 110 soal dan 21 sub-materi unik", () => {
  assert.equal(SKD_KISI_2026.reduce((sum, s) => sum + s.soal, 0), 110);
  const tags = SKD_KISI_2026.flatMap((s) => s.materi.map((m) => m.tag));
  assert.equal(tags.length, 21);
  assert.equal(new Set(tags).size, 21);
});

test("status jadwal per tanggal", () => {
  const [daftar, admin, skd] = PHASES;
  assert.deepEqual(phaseStatus(daftar, "2026-11-28"), ["now", "Sedang berjalan, sisa 17 atau 23 hari tergantung tanggal penutupan"]);
  assert.equal(phaseStatus(daftar, "2026-12-18")[1], "Mungkin sudah ditutup, cek SSCASN");
  assert.equal(phaseStatus(daftar, "2026-12-22")[0], "done");
  assert.equal(phaseStatus(admin, "2026-11-28")[1], "Dimulai setelah pendaftaran ditutup");
  assert.equal(phaseStatus(skd, "2026-11-28")[1], "Dimulai 66 hari lagi, 2 Feb 2027");
  assert.equal(scheduleSummary("2026-11-28"), "Sekarang: Pendaftaran di SSCASN. SKD dimulai 66 hari lagi.");
  assert.equal(regStatus("2026-11-28"), "Pendaftaran CASN 2026 sedang dibuka di SSCASN");
  assert.equal(regStatus("2026-12-25"), "Pendaftaran CASN 2026 sudah ditutup");
});
