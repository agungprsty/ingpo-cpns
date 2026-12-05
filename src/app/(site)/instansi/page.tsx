import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { InstansiSortSelect } from "@/components/search-forms";
import { getInstansiCompetition } from "@/lib/data";
import { formatGaji, formatNumber, SITE_URL } from "@/lib/format";
import { filterSortInstansi, formatPct1, formatRatio, parseInstansiSort, type InstansiSort } from "@/lib/pelamar";
import { breadcrumbLd, ldJson, ORG_ID, pageMeta } from "@/lib/seo";
import { formasiUrl } from "@/lib/url";

export async function generateMetadata({ searchParams }: PageProps<"/instansi">): Promise<Metadata> {
  const sp = await searchParams;
  const hasQuery = Boolean(first(sp.q) || (first(sp.urut) && first(sp.urut) !== "kursi"));
  return pageMeta({
    title: "Instansi dan persaingan pelamar CPNS 2026",
    description: "Bandingkan 22 instansi CPNS 2026 berdasarkan kuota kursi, jumlah pelamar, jumlah submit, rasio persaingan, dan kisaran gaji. Data SSCASN dan rilis resmi BKN.",
    path: "/instansi",
    index: !hasQuery,
  });
}

function instansiUrl(p: { urut?: InstansiSort; q?: string }) {
  const sp = new URLSearchParams();
  if (p.urut && p.urut !== "kursi") sp.set("urut", p.urut);
  if (p.q?.trim()) sp.set("q", p.q.trim());
  const qs = sp.toString();
  return qs ? `/instansi?${qs}` : "/instansi";
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

export default function Page({ searchParams }: PageProps<"/instansi">) {
  return (
    <Suspense fallback={<section className="page-head"><div className="wrap"><h1>Instansi CPNS 2026</h1><p className="lede-sm">Memuat daftar instansi dan data pelamar…</p></div></section>}>
      {searchParams.then((sp) => (
        <Content
          urut={parseInstansiSort(first(sp.urut))}
          q={first(sp.q).slice(0, 80)}
        />
      ))}
    </Suspense>
  );
}

async function Content({ urut, q }: { urut: InstansiSort; q: string }) {
  await connection();
  const comp = await getInstansiCompetition();
  const list = filterSortInstansi(comp.items, urut, q);
  const hasPelamar = comp.totals.pelamar > 0;
  const maxRatio = Math.max(...comp.items.map((x) => x.ratio ?? 0), 1);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dataset",
        name: "Peta Persaingan dan Pelamar Instansi CPNS 2026",
        description: `Perbandingan ${comp.items.length} instansi CPNS 2026 dengan ${formatNumber(comp.totals.kursi)} kursi${hasPelamar ? `, ${formatNumber(comp.totals.pelamar)} pelamar, dan ${formatNumber(comp.totals.submit)} submit menurut rilis BKN hingga ${comp.asOfLabel}` : ""}.`,
        url: `${SITE_URL}/instansi`,
        inLanguage: "id-ID",
        isAccessibleForFree: true,
        spatialCoverage: { "@type": "Place", name: "Indonesia" },
        creator: { "@id": ORG_ID },
        variableMeasured: ["Kuota kursi", "Jumlah pelamar", "Jumlah submit", "Rasio persaingan", "Kisaran gaji"],
      },
      {
        "@type": "ItemList",
        name: "Daftar instansi CPNS 2026",
        numberOfItems: comp.items.length,
        itemListElement: comp.items.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: item.nama,
          url: SITE_URL + formasiUrl({ instansi: item.nama }),
        })),
      },
      breadcrumbLd([["Beranda", "/"], ["Instansi", "/instansi"]]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      <section className="page-head ins-head">
        <div className="wrap">
          <h1>Instansi CPNS 2026</h1>
          <p className="lede-sm">
            {comp.items.length} instansi membuka {formatNumber(comp.totals.kursi)} kursi CPNS. Bandingkan kuota, pelamar, dan rasio persaingan sebelum memilih.
          </p>
          {hasPelamar && (
            <>
              <dl className="ins-kpis" aria-label="Ringkasan nasional pelamar CPNS">
                <div>
                  <dt>Kursi dibuka</dt>
                  <dd className="num">{formatNumber(comp.totals.kursi)}</dd>
                </div>
                <div>
                  <dt>Pelamar</dt>
                  <dd className="num">{formatNumber(comp.totals.pelamar)}</dd>
                </div>
                <div>
                  <dt>Submit, {formatPct1(comp.totals.submit, comp.totals.pelamar)}</dt>
                  <dd className="num">{formatNumber(comp.totals.submit)}</dd>
                </div>
                <div>
                  <dt>Rata-rata rasio</dt>
                  <dd className="num">{formatRatio(comp.totals.ratio)}</dd>
                </div>
              </dl>
              <p className="source ins-source">Data pelamar BKN hingga {comp.asOfLabel}.</p>
            </>
          )}
        </div>
      </section>

      <section className="rank-sec section" aria-label="Daftar instansi">
        <div className="wrap">
          <div className="ins-controls">
            <form className="ins-search" method="get" action="/instansi" role="search">
              {urut !== "kursi" && <input type="hidden" name="urut" value={urut} />}
              <label className="vh" htmlFor="ins-q">Cari nama instansi</label>
              <input
                className="input"
                id="ins-q"
                name="q"
                type="search"
                defaultValue={q}
                placeholder="Cari nama instansi"
              />
              <button className="btn btn-secondary" type="submit">Cari</button>
              {q && <Link className="btn btn-ghost" href={instansiUrl({ urut })}>Reset</Link>}
            </form>
            <InstansiSortSelect urut={urut} q={q} />
          </div>

          {list.length === 0 ? (
            <div className="state">
              <h2>Instansi tidak ditemukan</h2>
              <p>{q ? `Tidak ada instansi CPNS yang cocok dengan kata kunci ${q}.` : "Belum ada instansi CPNS pada pilihan ini."} Coba ubah pilihan atau tampilkan seluruh instansi.</p>
              <Link className="btn btn-secondary" href="/instansi">Tampilkan semua instansi</Link>
            </div>
          ) : (
            <>
              <div className="rank-head" aria-hidden="true">
                <span>#</span>
                <span>Instansi</span>
                <span>Rasio</span>
                <span>Pelamar</span>
                <span>Submit</span>
                <span>Kursi</span>
                <span>Gaji per bulan</span>
              </div>
              <ol className="rank-list">
                {list.map((s) => {
                  const gaji = formatGaji(s.gmin, s.gmax);
                  // Skala logaritmik agar rentang 0,96x hingga 81,7x tetap terbaca proporsional di ponsel.
                  const barPct = s.ratio !== null ? Math.max(10, Math.round((Math.log1p(s.ratio) / Math.log1p(maxRatio)) * 100)) : 0;
                  const barTone = s.level?.key === "sangat-ketat" ? "is-hot" : s.level?.key === "longgar" ? "is-cool" : "is-mid";
                  return (
                    <li key={s.nama}>
                      <Link href={formasiUrl({ instansi: s.nama })}>
                        <span className="rk-eyebrow">
                          <span className="rk num">{s.rank}</span>
                          {s.level ? (
                            <span className={`rk-lvl lvl-${s.level.key}`}>{s.level.label}</span>
                          ) : (
                            <span className="rk-lvl muted">Belum dirilis BKN</span>
                          )}
                        </span>

                        <span className="rk-main">
                          <span className="rk-name">
                            <span>{s.nama}{s.baru && <span className="new-tag">Baru</span>}</span>
                            <span className="rk-form-desk">{formatNumber(s.formasi)} formasi</span>
                          </span>
                          <span className="rk-ratio">
                            {s.ratio !== null && s.level ? (
                              <>
                                <b className={`num lvl-${s.level.key}`}>{formatRatio(s.ratio)}</b>
                                <span className={`rk-lvl-desk lvl-${s.level.key}`}>{s.level.label}</span>
                              </>
                            ) : (
                              <span className="muted">Belum dirilis</span>
                            )}
                          </span>
                        </span>

                        {s.ratio !== null && (
                          <span className="rk-bar" aria-hidden="true">
                            <i className={barTone} style={{ ["--w" as string]: `${barPct}%` }} />
                          </span>
                        )}

                        <span className="rk-metrics">
                          <span className="rk-kursi">
                            <b className="num">{formatNumber(s.kursi)}</b>
                            <span className="rk-lbl">Kursi</span>
                          </span>
                          <span className="rk-pelamar">
                            <span className="rk-val num">{s.pelamar !== null ? formatNumber(s.pelamar) : "Belum ada"}</span>
                            <span className="rk-lbl">Pelamar</span>
                          </span>
                          <span className="rk-submit">
                            <span className="rk-val num">{s.submit !== null ? formatNumber(s.submit) : "Belum ada"}</span>
                            <span className="rk-lbl">
                              {s.submit !== null && s.pelamar !== null ? `Submit, ${formatPct1(s.submit, s.pelamar)}` : "Submit"}
                            </span>
                            {s.submit !== null && s.pelamar !== null && (
                              <span className="rk-pct-desk">{formatPct1(s.submit, s.pelamar)}</span>
                            )}
                          </span>
                        </span>

                        <span className="rk-foot">
                          <span className="rk-form-mob">{formatNumber(s.formasi)} formasi</span>
                          <span className="rk-gaji">{gaji ?? "Gaji tidak dicantumkan"}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
              {hasPelamar && (
                <p className="source ins-footnote">
                  Keterangan: pelamar adalah akun yang sudah memilih formasi, sedangkan submit adalah pelamar yang sudah menyelesaikan pendaftaran. Sumber data BKN hingga {comp.asOfLabel} dan formasi aktif SSCASN.
                </p>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
