import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { FormasiRow } from "@/components/formasi-row";
import { FormasiFilters, SortSelect } from "@/components/search-forms";
import { jenisLabel, JENIS_ORDER } from "@/lib/cpns";
import { getOptions, getStats, PAGE, parseSearchParams, searchFormasi, type SearchParams } from "@/lib/data";
import { formatNumber, formatSnapshot, SITE_URL } from "@/lib/format";
import { breadcrumbLd, ldJson, pageMeta, WEBSITE_ID } from "@/lib/seo";
import { formasiUrl } from "@/lib/url";

export async function generateMetadata({ searchParams }: PageProps<"/formasi">): Promise<Metadata> {
  const p = parseSearchParams(await searchParams);
  const filters = (["pendidikan", "umur", "instansi", "jenis"] as const).filter((k) => p[k]);
  // Yang diindeks: daftar semua formasi, atau tepat satu filter jurusan/instansi yang dikenal (urut/n ikut canonical bersih).
  if (filters.length === 0) {
    const s = await getStats();
    return pageMeta({
      title: "Daftar formasi CPNS 2026 dari SSCASN",
      description: `${formatNumber(s.formasi)} formasi CPNS 2026 dengan ${formatNumber(s.kursi)} kursi dari ${s.instansi} instansi. Saring berdasarkan jurusan di ijazah, umur, instansi, dan jenis formasi.`,
      path: "/formasi",
    });
  }
  const opts = await getOptions();
  const P = p.pendidikan?.toUpperCase();
  const single = filters.length === 1 && (P ? opts.pendidikan.some((o) => o.value === P) : !!p.instansi && opts.instansi.some((o) => o.value === p.instansi));
  if (single) {
    const r = await searchFormasi(P ? { pendidikan: P } : { instansi: p.instansi });
    const path = formasiUrl(P ? { pendidikan: P } : { instansi: p.instansi });
    return P
      ? pageMeta({
          title: `Formasi CPNS 2026 jurusan ${P}`,
          description: `${formatNumber(r.total)} formasi CPNS 2026 dengan ${formatNumber(r.kursi)} kursi menerima lulusan ${P}. Lihat instansi, gaji, batas usia, dan syaratnya. Data dari SSCASN.`,
          path, index: r.total > 0,
        })
      : pageMeta({
          title: `Formasi CPNS 2026 ${p.instansi}`,
          description: `${p.instansi} membuka ${formatNumber(r.total)} formasi CPNS 2026 dengan ${formatNumber(r.kursi)} kursi. Lihat jabatan, jurusan yang diterima, gaji, dan batas usia.`,
          path, index: r.total > 0,
        });
  }
  return pageMeta({
    title: P ? `Formasi CPNS 2026 untuk ${P}` : "Hasil pencarian formasi CPNS 2026",
    description: "Hasil saringan formasi CPNS 2026 berdasarkan jurusan, umur, instansi, dan jenis formasi. Data dari SSCASN.",
    path: "/formasi", index: false,
  });
}

export default function Page({ searchParams }: PageProps<"/formasi">) {
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>Formasi CPNS 2026</h1>
          <p className="lede-sm wide-block">
            Saring berdasarkan jurusan di ijazah, umur, instansi, dan jenis formasi. Masih bimbang? <Link href="/bantu-pilih">Coba Bantu Pilih</Link>.
          </p>
          <Suspense fallback={null}><Snapshot /></Suspense>
        </div>
      </section>
      <Suspense fallback={<div className="wrap search-layout" aria-busy="true"><p className="muted">Memuat formasi…</p></div>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Snapshot() {
  await connection();
  const { updatedAt } = await getStats();
  return updatedAt ? <p className="source" style={{ marginTop: 8 }}>Data SSCASN diambil {formatSnapshot(updatedAt)}</p> : null;
}

const LABEL: Record<string, string> = { pendidikan: "Jurusan", umur: "Umur", instansi: "Instansi", jenis: "Jenis formasi" };
const valueText = (k: string, v: string) => {
  if (k === "umur") return `${v} tahun`;
  if (k === "jenis") return jenisLabel(v);
  return v;
};

async function Results({ searchParams }: Pick<PageProps<"/formasi">, "searchParams">) {
  const q: SearchParams = parseSearchParams(await searchParams);
  await connection();
  const [opts, res] = await Promise.all([getOptions(), searchFormasi(q)]);
  const filterKeys = (["pendidikan", "umur", "instansi", "jenis"] as const).filter((k) => q[k]);
  const without = (k: string) => formasiUrl({ ...q, [k]: undefined, n: undefined });
  const total = opts.jenis.reduce((n, j) => n + j.formasi, 0);
  const jenis = JENIS_ORDER.map((j) => opts.jenis.find((x) => x.value === j)).filter((x) => x !== undefined);
  const more = res.total - res.rows.length;
  const crumbs: [string, string][] = [["Beranda", "/"], ["Formasi", "/formasi"]];
  if (filterKeys.length === 1 && q.instansi) crumbs.push([q.instansi, formasiUrl({ instansi: q.instansi })]);
  else if (filterKeys.length === 1 && q.pendidikan) crumbs.push([q.pendidikan, formasiUrl({ pendidikan: q.pendidikan })]);
  const listLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: filterKeys.length === 1 && q.pendidikan
          ? `Formasi CPNS 2026 jurusan ${q.pendidikan}`
          : filterKeys.length === 1 && q.instansi
            ? `Formasi CPNS 2026 ${q.instansi}`
            : "Daftar formasi CPNS 2026 dari SSCASN",
        url: SITE_URL + crumbs[crumbs.length - 1][1],
        inLanguage: "id-ID",
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: res.total,
          itemListElement: res.rows.slice(0, 10).map((r, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: `${r.namaJabatan} di ${r.instansi}`,
            url: `${SITE_URL}/formasi/${r.id}`,
          })),
        },
      },
      breadcrumbLd(crumbs),
    ],
  };
  return (
    <div className="wrap search-layout">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(listLd) }} />
      <FormasiFilters
        q={q}
        total={total}
        jenis={jenis}
        pendidikan={opts.pendidikan.map((o) => ({ value: o.value, label: o.value, meta: `${formatNumber(o.kursi)} kursi` }))}
        instansi={opts.instansi.map((o) => ({ value: o.value, label: o.value, meta: `${formatNumber(o.kursi)} kursi` }))}
      />
      <section className="results-col" aria-labelledby="hasil-title">
        <div className="results-tools">
          <div>
            <h2 id="hasil-title" tabIndex={-1}>{filterKeys.length ? "Hasil" : "Semua formasi"}</h2>
            <p className="muted" aria-live="polite">{formatNumber(res.total)} formasi, {formatNumber(res.kursi)} kursi</p>
          </div>
          <SortSelect q={q} />
        </div>
        {filterKeys.length > 0 && (
          <div className="filters">
              <span className="lbl-inline">Filter aktif:</span>
              {filterKeys.map((k) => (
                <Link key={k} className="fchip" href={without(k)} scroll={false} aria-label={`Hapus filter ${LABEL[k].toLowerCase()} ${valueText(k, q[k]!)}`}>
                  <span>{LABEL[k]}: <b>{valueText(k, q[k]!)}</b></span><span className="x" aria-hidden="true">×</span>
                </Link>
              ))}
              <Link className="reset" href="/formasi" scroll={false}>Reset filter</Link>
          </div>
        )}
        {res.rows.length ? (
          <ol className="rows">{res.rows.map((r, i) => <FormasiRow key={r.id} r={r} i={i % PAGE} />)}</ol>
        ) : (
          <ol className="rows">
            <li className="state">
              <h3>Belum ada formasi yang cocok</h3>
              <p>Baru {opts.instansi.length} instansi yang mengunggah formasi CPNS dan jumlahnya terus bertambah selama pendaftaran. Pastikan juga nama jurusan sama persis dengan ijazah.</p>
              {q.umur
                ? <Link className="btn btn-secondary" href={without("umur")} scroll={false}>Cari tanpa filter umur</Link>
                : <Link className="btn btn-secondary" href="/formasi" scroll={false}>Hapus semua filter</Link>}
            </li>
          </ol>
        )}
        {more > 0 && (
          <div className="more-rows">
            <Link className="btn btn-secondary" href={formasiUrl({ ...q, n: res.n + PAGE })} scroll={false}>
              Tampilkan {formatNumber(Math.min(PAGE, more))} lagi dari {formatNumber(more)}
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
