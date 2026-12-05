import { test } from "node:test";
import assert from "node:assert/strict";
import { compareTwoInstansi, expandLokasiKeywords, getSkbProfile, matchesLokasi, rankRecommendations, type AdvisorCandidate } from "./advisor.ts";
import { BKN_INITIAL_ROWS, mergeInstansiWithPelamar, type BaseInstansi } from "./pelamar.ts";

const BASE_INS: BaseInstansi[] = [
  { nama: "Kementerian Kehutanan", slug: "kemenhut", formasi: 3782, kursi: 70000, gmin: 2184000, gmax: 8500000, baru: false, rank: 1 },
  { nama: "Badan Pemeriksa Keuangan", slug: "bpk", formasi: 51, kursi: 952, gmin: 13000000, gmax: 19000000, baru: false, rank: 2 },
  { nama: "Kementerian Kesehatan", slug: "kemenkes", formasi: 9922, kursi: 12612, gmin: 6236300, gmax: 12714000, baru: false, rank: 3 },
  { nama: "Kementerian Koperasi", slug: "kemenkop", formasi: 274, kursi: 986, gmin: 4977040, gmax: 8307800, baru: false, rank: 4 },
];
const { items: COMP } = mergeInstansiWithPelamar(BASE_INS, BKN_INITIAL_ROWS);

const CANDIDATES: AdvisorCandidate[] = [
  { id: "1", namaJabatan: "Analis Kebijakan", instansi: "Kementerian Kehutanan", lokasiFormasi: "Jakarta", jenisFormasi: "UMUM", jumlah: 15, usiaMin: 18, usiaMax: 35, penghasilanMin: 5000000, penghasilanMax: 8500000, isButuhStr: false },
  { id: "2", namaJabatan: "Pemeriksa Ahli Pertama", instansi: "Badan Pemeriksa Keuangan", lokasiFormasi: "Jakarta", jenisFormasi: "UMUM", jumlah: 4, usiaMin: 18, usiaMax: 35, penghasilanMin: 13000000, penghasilanMax: 19000000, isButuhStr: false },
  { id: "3", namaJabatan: "Perawat Ahli Pertama", instansi: "Kementerian Kesehatan", lokasiFormasi: "Surabaya", jenisFormasi: "UMUM", jumlah: 2, usiaMin: 18, usiaMax: 35, penghasilanMin: 6500000, penghasilanMax: 9000000, isButuhStr: true },
  { id: "4", namaJabatan: "Pengawas Koperasi", instansi: "Kementerian Koperasi", lokasiFormasi: "Bandung", jenisFormasi: "UMUM", jumlah: 1, usiaMin: 18, usiaMax: 35, penghasilanMin: 5000000, penghasilanMax: 8300000, isButuhStr: false },
];

test("rankRecommendations menyaring STR dan memilih kandidat sesuai prioritas", () => {
  const longgar = rankRecommendations(CANDIDATES, COMP, {
    pendidikan: "S-1 HUKUM", prioritas: "longgar", skb: "bebas", punyaStr: false, hindariSatuKursi: true,
  });
  assert.equal(longgar.recommendations.some((r) => r.candidate.isButuhStr), false);
  assert.equal(longgar.recommendations[0].candidate.instansi, "Kementerian Kehutanan");
  assert.equal(longgar.recommendations[0].badge, "Rekomendasi utama");

  const gaji = rankRecommendations(CANDIDATES, COMP, {
    pendidikan: "S-1 HUKUM", prioritas: "gaji", skb: "bebas", punyaStr: false, hindariSatuKursi: false,
  });
  assert.equal(gaji.recommendations[0].candidate.instansi, "Badan Pemeriksa Keuangan");

  const fullCat = rankRecommendations(CANDIDATES, COMP, {
    pendidikan: "S-1 HUKUM", prioritas: "seimbang", skb: "cat", punyaStr: false, hindariSatuKursi: false,
  });
  assert.equal(fullCat.recommendations.length, 1);
  assert.equal(fullCat.recommendations[0].candidate.instansi, "Kementerian Koperasi");
  assert.equal(getSkbProfile("Kementerian Koperasi").fullCat, true);

  const bandung = rankRecommendations(CANDIDATES, COMP, {
    pendidikan: "S-1 HUKUM", penempatan: "Bandung", prioritas: "seimbang", skb: "bebas", punyaStr: false, hindariSatuKursi: false,
  });
  assert.equal(bandung.recommendations.length, 1);
  assert.equal(bandung.recommendations[0].candidate.lokasiFormasi, "Bandung");
  assert.equal(matchesLokasi("Kementerian Kehutanan | Balai Lampung", "Sumatera"), true);
  assert.equal(matchesLokasi("Kementerian Kehutanan | Balai Taman Nasional Way Kambas", "Lampung"), true);
  assert.equal(expandLokasiKeywords("Pusat / Jakarta").includes("unit pusat"), true);

  // Jangan pernah melompat ke pulau lain (mis. Papua) saat wilayah Lampung tidak cocok
  const papuaOnly: AdvisorCandidate[] = [
    { ...CANDIDATES[0], id: "p1", lokasiFormasi: "Balai Penegakan Hukum Kehutanan Wilayah Maluku dan Papua" },
  ];
  const noCrossIsland = rankRecommendations(papuaOnly, COMP, {
    pendidikan: "SLTA SEDERAJAT", penempatan: "Lampung", prioritas: "seimbang", skb: "bebas", punyaStr: false, hindariSatuKursi: false,
  });
  assert.equal(noCrossIsland.recommendations.length, 0);
});

test("compareTwoInstansi menghasilkan pemenang rasio, gaji, SKB, dan kesimpulan objektif", () => {
  const kemenhut = COMP.find((c) => c.nama === "Kementerian Kehutanan")!;
  const bpk = COMP.find((c) => c.nama === "Badan Pemeriksa Keuangan")!;
  const v = compareTwoInstansi(kemenhut, bpk);
  assert.equal(v.metrics.find((m) => m.label === "Rasio persaingan BKN")?.winner, "a");
  assert.equal(v.metrics.find((m) => m.label === "Kisaran gaji per bulan")?.winner, "b");
  assert.match(v.pickAIf, /Kementerian Kehutanan/);
  assert.match(v.pickBIf, /Badan Pemeriksa Keuangan/);
});
