import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BKN_INITIAL_ROWS,
  canonicalInstansiName,
  crowdCounts,
  filterSortInstansi,
  formatRatio,
  ketatLevel,
  mergeInstansiWithPelamar,
  parsePelamarPaste,
  ratioHumanText,
  topPersaingan,
  type BaseInstansi,
} from "./pelamar.ts";

test("data awal BKN cocok dengan total infografis 570.546 pelamar dan 191.426 submit", () => {
  assert.equal(BKN_INITIAL_ROWS.length, 22);
  assert.equal(BKN_INITIAL_ROWS.reduce((a, r) => a + r.pelamar, 0), 570_546);
  assert.equal(BKN_INITIAL_ROWS.reduce((a, r) => a + r.submit, 0), 191_426);
});

test("canonicalInstansiName memetakan alias BKKBN ke nama resmi SSCASN", () => {
  const full = "Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional";
  assert.equal(canonicalInstansiName("Kementerian Kependudukan Dan Pembangunan Keluarga/BKKBN", [full]), full);
  assert.equal(canonicalInstansiName("kementerian hukum", ["Kementerian Hukum"]), "Kementerian Hukum");
});

test("mergeInstansiWithPelamar menghitung rasio, urut ketat/longgar, dan menangani instansi belum dirilis BKN", () => {
  const base: BaseInstansi[] = [
    { nama: "Kementerian Kehutanan", slug: "kementerian-kehutanan", formasi: 500, kursi: 70000, gmin: 5e6, gmax: 9e6, baru: false, rank: 1 },
    { nama: "Badan Siber dan Sandi Negara", slug: "bssn", formasi: 2, kursi: 200, gmin: 6e6, gmax: 10e6, baru: false, rank: 2 },
    { nama: "Kementerian Imigrasi dan Pemasyarakatan", slug: "imigrasi", formasi: 100, kursi: 10000, gmin: 5e6, gmax: 9e6, baru: false, rank: 3 },
    { nama: "Instansi Baru Belum Di BKN", slug: "baru", formasi: 10, kursi: 50, gmin: null, gmax: null, baru: true, rank: 4 },
  ];
  const { items, totals } = mergeInstansiWithPelamar(base, BKN_INITIAL_ROWS);
  assert.equal(totals.pelamar, 570_546);
  assert.equal(totals.submit, 191_426);
  assert.equal(totals.matchedInstansi, 3);

  const ketat = filterSortInstansi(items, "ketat");
  assert.equal(ketat[0].nama, "Badan Siber dan Sandi Negara");
  assert.equal(formatRatio(ketat[0].ratio!), "81,7x");
  assert.equal(ketat[0].level?.key, "sangat-ketat");
  assert.equal(ketat[3].pelamar, null); // null selalu di akhir

  const sedang = filterSortInstansi(items, "sedang");
  assert.equal(sedang.length, 1);
  assert.equal(sedang[0].nama, "Kementerian Imigrasi dan Pemasyarakatan");
  assert.equal(sedang[0].level?.key, "sedang");

  const longgar = filterSortInstansi(items, "longgar");
  assert.equal(longgar[0].nama, "Kementerian Kehutanan");
  assert.equal(longgar[0].level?.key, "longgar");
  assert.equal(longgar[3].pelamar, null);

  const filtered = filterSortInstansi(items, "kursi", "siber");
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].nama, "Badan Siber dan Sandi Negara");

  const top = topPersaingan(items, 1);
  assert.equal(top.ketat[0].nama, "Badan Siber dan Sandi Negara");
  assert.equal(top.longgar[0].nama, "Kementerian Kehutanan");
});

test("ketatLevel dan formatRatio menangani batas dan rasio di bawah 1", () => {
  assert.equal(ketatLevel(25).key, "sangat-ketat");
  assert.equal(ketatLevel(10).key, "ketat");
  assert.equal(ketatLevel(4).key, "sedang");
  assert.equal(ketatLevel(0.96).key, "longgar");
  assert.equal(formatRatio(0.957), "0,96x");
  assert.equal(formatRatio(1.397), "1,4x");
  assert.equal(ratioHumanText(0.96), "Belum sampai 1 orang per 1 kursi");
  assert.equal(ratioHumanText(1.4), "1 sampai 2 orang berebut 1 kursi");
  assert.equal(ratioHumanText(81.7), "Sekitar 82 orang berebut 1 kursi");
  assert.deepEqual(crowdCounts(0.96, 10), { totalPeople: 1, rivalsShown: 0, hasPartial: false, overflow: 0 });
  assert.deepEqual(crowdCounts(1.4, 10), { totalPeople: 2, rivalsShown: 0, hasPartial: true, overflow: 0 });
  assert.deepEqual(crowdCounts(81.7, 10), { totalPeople: 82, rivalsShown: 9, hasPartial: false, overflow: 72 });
  assert.deepEqual(crowdCounts(81.7, 120), { totalPeople: 82, rivalsShown: 81, hasPartial: false, overflow: 0 });
});

test("parsePelamarPaste menerima tabel ber-tab, bernomor urut, dan menolak submit > pelamar", () => {
  const known = ["Kementerian Hukum", "Badan Intelijen Negara"];
  const ok = parsePelamarPaste("No\tInstansi\tPelamar\tSubmit\n1\tKementerian Hukum\t67.288\t28.817\n2\tBadan Intelijen Negara\t1.963\t154", known);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.rows.length, 2);
    assert.equal(ok.rows[0].pelamar, 67288);
    assert.equal(ok.rows[0].submit, 28817);
    assert.deepEqual(ok.unmatched, []);
  }
  const bad = parsePelamarPaste("Kementerian Hukum\t100\t200", known);
  assert.equal(bad.ok, false);
});
