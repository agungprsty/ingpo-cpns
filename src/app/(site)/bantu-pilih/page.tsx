import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BantuPilihClient } from "@/components/bantu-pilih-client";
import {
  parsePrioritas,
  parseSkbPref,
  rankRecommendations,
  type AdvisorInput,
} from "@/lib/advisor";
import { getAdvisorCandidates, getInstansiCompetition, getOptions } from "@/lib/data";
import { formatNumber, SITE_URL } from "@/lib/format";
import { breadcrumbLd, ldJson, ORG_ID, pageMeta } from "@/lib/seo";

const TITLE = "Bantu Pilih formasi CPNS 2026 sesuai jurusan dan penempatan";
const DESC = "Masih bingung daftar CPNS 2026 ke mana? Masukkan jurusan ijazah, wilayah penempatan, dan prioritasmu atau adu 2 instansi berbasis data SSCASN dan pelamar BKN.";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

export async function generateMetadata({ searchParams }: PageProps<"/bantu-pilih">): Promise<Metadata> {
  const sp = await searchParams;
  const jurusan = first(sp.jurusan).slice(0, 120);
  const penempatan = first(sp.penempatan).slice(0, 60);
  const hasQuery = Boolean(jurusan || penempatan || first(sp.a));
  if (jurusan) {
    const locPart = penempatan ? ` penempatan ${penempatan}` : "";
    const qs = new URLSearchParams();
    qs.set("jurusan", jurusan);
    if (penempatan) qs.set("penempatan", penempatan);
    if (first(sp.umur)) qs.set("umur", first(sp.umur));
    if (first(sp.prioritas)) qs.set("prioritas", first(sp.prioritas));
    return pageMeta({
      title: `Rekomendasi CPNS 2026 ${jurusan}${locPart}`,
      description: `Lihat rekomendasi formasi CPNS 2026 terbaik untuk lulusan ${jurusan}${locPart} berdasarkan data SSCASN dan rasio pelamar BKN.`,
      path: "/bantu-pilih",
      ogUrl: `/bantu-pilih?${qs.toString()}`,
      index: false,
    });
  }
  return pageMeta({
    title: TITLE,
    description: DESC,
    path: "/bantu-pilih",
    index: !hasQuery,
  });
}

const FAQS: { q: string; a: string }[] = [
  {
    q: "Bagaimana cara Bantu Pilih menentukan rekomendasi formasi?",
    a: "Sistem menyaring formasi aktif SSCASN yang cocok dengan jurusan ijazah, wilayah penempatan, umur, jalur, dan kepemilikan STR, lalu memberi skor berdasarkan prioritas pilihanmu dengan menggabungkan rasio pelamar BKN, jumlah kursi, kisaran gaji, dan jenis ujian SKB.",
  },
  {
    q: "Apakah rekomendasi di sini menjamin kelulusan CPNS?",
    a: "Tidak. Rekomendasi bersifat objektif berdasarkan data publik SSCASN dan rilis pelamar BKN saat ini. Keputusan akhir tetap di tanganmu setelah membaca pengumuman resmi instansi dan mencocokkan berkas di SSCASN.",
  },
  {
    q: "Lebih baik pilih instansi bergaji tinggi atau rasio longgar?",
    a: "Jika ingin memaksimalkan peluang lolos, utamakan rasio pelamar BKN yang longgar dan jabatan berkuota lebih dari 1 kursi. Jika percaya diri dengan skor CAT SKD dan kesiapan SKB, instansi bergaji tinggi tetap layak dipilih meski persaingannya ketat.",
  },
];

const PAGE_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Bantu Pilih Formasi CPNS 2026",
      description: DESC,
      url: `${SITE_URL}/bantu-pilih`,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      inLanguage: "id-ID",
      isAccessibleForFree: true,
      featureList: [
        "Rekomendasi formasi CPNS 2026 sesuai jurusan ijazah",
        "Saringan wilayah penempatan seluruh Indonesia",
        "Penilaian rasio pelamar BKN, kuota kursi, gaji, dan SKB Full CAT",
        "Perbandingan langsung 2 instansi secara berdampingan",
      ],
      publisher: { "@id": ORG_ID },
      offers: { "@type": "Offer", price: "0", priceCurrency: "IDR" },
    },
    {
      "@type": "FAQPage",
      inLanguage: "id-ID",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
    breadcrumbLd([["Beranda", "/"], ["Bantu Pilih", "/bantu-pilih"]]),
  ],
};

export default function Page({ searchParams }: PageProps<"/bantu-pilih">) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(PAGE_LD) }} />
      <section className="page-head bp-head">
        <div className="wrap">
          <h1>Bantu Pilih formasi CPNS 2026</h1>
          <p className="lede-sm">
            Isi jurusan, wilayah, dan prioritasmu untuk mendapatkan rekomendasi formasi terbaik, atau <a href="#adu-instansi">adu 2 instansi langsung</a>.
          </p>
        </div>
      </section>
      <Suspense fallback={<section className="section alt"><div className="wrap"><p className="muted">Memuat data formasi dan pelamar…</p></div></section>}>
        <AdvisorContent searchParams={searchParams} />
      </Suspense>
      <section className="section alt faq-sec" aria-labelledby="bp-faq-title">
        <div className="wrap">
          <h2 id="bp-faq-title" className="h">Pertanyaan tentang cara memilih formasi</h2>
          <div className="faq">
            {FAQS.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <div className="faq-a"><p>{f.a}</p></div>
              </details>
            ))}
          </div>
          <p className="source" style={{ marginTop: 20 }}>
            Butuh bantuan mengecek syarat tertentu? Baca <Link href="/funfact">catatan syarat SK instansi</Link> atau <Link href="/kontak">kirim pesan lewat halaman kontak</Link>.
          </p>
        </div>
      </section>
    </>
  );
}

async function AdvisorContent({ searchParams }: Pick<PageProps<"/bantu-pilih">, "searchParams">) {
  await connection();
  const sp = await searchParams;
  const jurusan = first(sp.jurusan).slice(0, 120);
  const rawUmur = Number(first(sp.umur));
  const umur = Number.isInteger(rawUmur) && rawUmur >= 15 && rawUmur <= 70 ? rawUmur : undefined;
  const jenis = first(sp.jenis).slice(0, 40) || undefined;
  const penempatan = first(sp.penempatan).slice(0, 60) || undefined;
  const prioritas = parsePrioritas(first(sp.prioritas));
  const skb = parseSkbPref(first(sp.skb));
  const punyaStr = first(sp.str) === "ya";
  const hindariSatuKursi = first(sp.kursi) !== "1";

  const input: AdvisorInput = { pendidikan: jurusan, umur, jenis, penempatan, prioritas, skb, punyaStr, hindariSatuKursi };

  const [opts, comp, candidates] = await Promise.all([
    getOptions(),
    getInstansiCompetition(),
    jurusan ? getAdvisorCandidates({ pendidikan: jurusan, umur, jenis, penempatan }) : Promise.resolve([]),
  ]);

  const result = jurusan ? rankRecommendations(candidates, comp.items, input, 5) : null;
  const pendOpts = opts.pendidikan.map((o) => ({ value: o.value, label: o.value, meta: `${formatNumber(o.kursi)} kursi` }));

  return (
    <BantuPilihClient
      key={`${jurusan}|${umur ?? ""}|${jenis ?? ""}|${penempatan ?? ""}|${prioritas}|${skb}|${punyaStr}|${hindariSatuKursi}`}
      pendidikanOpts={pendOpts}
      competition={comp.items}
      initialInput={input}
      result={result}
      asOfLabel={comp.asOfLabel}
      initialA={first(sp.a) || undefined}
      initialB={first(sp.b) || undefined}
    />
  );
}
