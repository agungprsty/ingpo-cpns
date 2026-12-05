import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BackToResults, FitCheck } from "@/components/detail-client";
import { FormasiRow } from "@/components/formasi-row";
import { ShareButton } from "@/components/share-button";
import { jenisLabel, PHASES, ruleText } from "@/lib/cpns";
import { getFormasi, getInstansiCompetition, getOptions, getSimilar, type FormasiDetail } from "@/lib/data";
import { formatGaji, formatNumber, formatUsia, sameText, SITE_URL, SSCASN_URL } from "@/lib/format";
import { formatPct1, formatRatio } from "@/lib/pelamar";
import { ldJson, pageMeta } from "@/lib/seo";
import { formasiUrl } from "@/lib/url";

export async function generateMetadata({ params }: PageProps<"/formasi/[id]">): Promise<Metadata> {
  const f = await getFormasi((await params).id);
  if (!f) return { title: "Formasi tidak ditemukan" };
  const gaji = formatGaji(f.penghasilanMin, f.penghasilanMax);
  const usia = formatUsia(f.usiaMin, f.usiaMax);
  const jur = f.pendidikan.length > 4 ? `${f.pendidikan.slice(0, 4).join(", ")}, dan ${f.pendidikan.length - 4} jurusan lain` : f.pendidikan.join(", ");
  return pageMeta({
    title: `${f.namaJabatan} di ${f.instansi}, CPNS 2026`,
    description: [
      `${formatNumber(f.jumlah)} kursi CPNS 2026 untuk ${f.namaJabatan} di ${sameText(f.lokasiFormasi, f.instansi) ? f.instansi : `${f.instansi}, ${f.lokasiFormasi}`}.`,
      gaji && `Gaji ${gaji} per bulan.`, usia && `Usia ${usia}.`, jur && `Jurusan: ${jur}.`,
      "Cek kecocokan ijazah dan umurmu.",
    ].filter(Boolean).join(" "),
    path: `/formasi/${f.id}`,
    index: f.isActive, // formasi yang sudah hilang dari SSCASN tidak perlu muncul di Google
  });
}

export default function Page({ params }: PageProps<"/formasi/[id]">) {
  return (
    <Suspense fallback={<section className="detail-head alt"><div className="wrap"><h1>Memuat formasi</h1></div></section>}>
      {params.then(({ id }) => <Detail id={id} />)}
    </Suspense>
  );
}

async function Detail({ id }: { id: string }) {
  await connection();
  const f = await getFormasi(id);
  if (!f) notFound();
  const [similar, opts, comp] = await Promise.all([getSimilar(f.id, f.namaJabatan, f.instansi), getOptions(), getInstansiCompetition()]);
  const ins = comp.items.find((x) => x.nama === f.instansi);
  const gaji = formatGaji(f.penghasilanMin, f.penghasilanMax);
  const usia = formatUsia(f.usiaMin, f.usiaMax);
  return (
    <>
      {f.isActive && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(f) }} />}
      <section className="detail-head alt">
        <div className="wrap">
          <nav aria-label="Jejak halaman">
            <ol className="crumbs">
              <li><Link href="/formasi">Formasi</Link></li>
              <li><Link href={formasiUrl({ instansi: f.instansi })}>{f.instansi}</Link></li>
              <li aria-current="page">{f.namaJabatan}</li>
            </ol>
          </nav>
          {f.jenisFormasi !== "UMUM" && <p className="jenis-tag">Formasi {jenisLabel(f.jenisFormasi).toLowerCase()}</p>}
          <h1>{f.namaJabatan}</h1>
          <p className="loc">{sameText(f.lokasiFormasi, f.instansi) ? f.instansi : `${f.instansi}, ${f.lokasiFormasi}`}</p>
          {ins && ins.pelamar !== null && ins.ratio !== null && ins.level && (
            <p className="detail-compete-note">
              Persaingan instansi <b className={`lvl-${ins.level.key}`}>{ins.level.label.toLowerCase()}</b>, <span className="num">{formatRatio(ins.ratio)}</span> dari <span className="num">{formatNumber(ins.pelamar)}</span> pelamar.
            </p>
          )}
          {!f.isActive && <p className="form-status error" style={{ marginTop: 16 }}>Formasi ini sudah tidak tercantum di SSCASN.</p>}
          <dl className="specs">
            <div><dt>kursi</dt><dd className="num">{formatNumber(f.jumlah)}</dd></div>
            <div><dt>penghasilan per bulan</dt><dd className="num">{gaji ?? "Tidak dicantumkan"}</dd></div>
            <div><dt>batas usia</dt><dd className="num">{usia ?? "Tidak dicantumkan"}</dd></div>
          </dl>
          <div className="cta-row">
            <a className="btn btn-primary" href={SSCASN_URL} target="_blank" rel="noopener">Daftar di situs resmi SSCASN</a>
            <BackToResults />
            <ShareButton
              title={`${f.namaJabatan} di ${f.instansi}, CPNS 2026 | antiCPNS`}
              text={`Cek formasi ${f.namaJabatan} di ${f.instansi} untuk ${formatNumber(f.jumlah)} kursi CPNS 2026 di antiCPNS.`}
              label="Bagikan"
            />
          </div>
        </div>
      </section>
      <section className="detail-body">
        <div className="wrap detail-grid">
          <div>
            <div className="block">
              <h2>Jurusan yang diterima</h2>
              {f.pendidikan.length ? (
                <ul className="jurusan-list">
                  {f.pendidikan.map((p) => <li key={p}>{p}</li>)}
                </ul>
              ) : (
                <p className="note">Tidak dicantumkan di data SSCASN. Cek pengumuman resmi instansi.</p>
              )}
            </div>
            {f.jobdesc && <div className="block"><h2>Uraian tugas</h2><p>{f.jobdesc}</p></div>}
            <div className="block">
              <h2>Dokumen persyaratan khusus</h2>
              <ul className="doc-list">
                {f.persyaratan.length
                  ? f.persyaratan.map((d) => <li key={d.nama}><span>{d.nama}</span><span className={`req ${d.wajib ? "" : "opt"}`}>{d.wajib ? "Wajib" : "Opsional"}</span></li>)
                  : <li><span>Tidak ada dokumen khusus di data SSCASN.</span><span /></li>}
              </ul>
              {f.isButuhStr && <p className="note">Formasi ini mewajibkan Surat Tanda Registrasi atau STR yang masih berlaku.</p>}
              <p className="note">Persyaratan umum lain ada di pengumuman resmi instansi di SSCASN.</p>
            </div>
            <div className="block">
              <h2>Ambang batas SKD untuk formasi ini</h2>
              <div className="rule-box"><span className="muted">Jenis formasi: {jenisLabel(f.jenisFormasi)}</span><b>Minimal {ruleText(f.jenisFormasi)}</b></div>
              <Link className="text-link" href={`/skd?jenis=${encodeURIComponent(f.jenisFormasi)}`}>Hitung nilai tryout-mu</Link>
            </div>
            {ins && ins.pelamar !== null && ins.submit !== null && ins.ratio !== null && ins.level && (
              <div className="block">
                <h2>Persaingan tingkat instansi</h2>
                <dl className="ins-mini">
                  <div><dt>Pelamar instansi</dt><dd className="num">{formatNumber(ins.pelamar)}</dd></div>
                  <div><dt>Sudah submit</dt><dd className="num">{formatNumber(ins.submit)}</dd></div>
                  <div><dt>Total kursi instansi</dt><dd className="num">{formatNumber(ins.kursi)}</dd></div>
                  <div><dt>Rasio instansi</dt><dd className={`num lvl-${ins.level.key}`}>{formatRatio(ins.ratio)}</dd></div>
                </dl>
                <p className="note">
                  Keketatan tingkat instansi tergolong {ins.level.label.toLowerCase()} dengan {formatPct1(ins.submit, ins.pelamar)} pelamar sudah submit berdasarkan data BKN hingga {comp.asOfLabel}. Angka ini merupakan total seluruh formasi di {f.instansi}, bukan pelamar khusus jabatan ini.
                </p>
                <Link className="text-link" href="/instansi?urut=ketat">Bandingkan persaingan semua instansi</Link>
              </div>
            )}
            {similar.length > 0 && <div className="block"><h2>Formasi serupa</h2><ol className="rows">{similar.map((r, i) => <FormasiRow key={r.id} r={r} i={i} />)}</ol></div>}
          </div>
          <aside className="detail-aside" aria-labelledby="check-title">
            <FitCheck pendidikan={f.pendidikan} usiaMin={f.usiaMin} usiaMax={f.usiaMax} jenis={f.jenisFormasi}
              options={opts.pendidikan.map((o) => ({ value: o.value, label: o.value, meta: `${formatNumber(o.kursi)} kursi` }))} />
          </aside>
        </div>
      </section>
    </>
  );
}

function jsonLd(f: FormasiDetail) {
  const url = `${SITE_URL}/formasi/${f.id}`;
  const daftar = PHASES[0];
  const job = {
    "@type": "JobPosting",
    identifier: { "@type": "PropertyValue", name: "SSCASN", value: f.id },
    title: f.namaJabatan,
    description: [f.jobdesc || `Formasi CPNS ${f.namaJabatan} di ${f.instansi}, ${f.lokasiFormasi}.`, f.pendidikan.length ? `Kualifikasi pendidikan: ${f.pendidikan.join(", ")}.` : ""].filter(Boolean).join(" "),
    datePosted: new Date(f.firstSeenAt).toISOString().slice(0, 10),
    dateModified: new Date(f.lastSeenAt).toISOString().slice(0, 10),
    validThrough: `${daftar.endMax ?? daftar.end}T23:59:59+07:00`, // batas terakhir pendaftaran yang diumumkan
    employmentType: "FULL_TIME",
    industry: "Pemerintahan",
    directApply: false, // pendaftaran di SSCASN, bukan di situs ini
    hiringOrganization: { "@type": "GovernmentOrganization", name: f.instansi },
    jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: f.lokasiFormasi, addressCountry: "ID" } },
    applicantLocationRequirements: { "@type": "Country", name: "Indonesia" },
    ...(f.pendidikan.length > 0 && {
      educationRequirements: { "@type": "EducationalOccupationalCredential", credentialCategory: f.pendidikan.slice(0, 10).join(", ") },
    }),
    totalJobOpenings: f.jumlah,
    url,
    ...(f.penghasilanMin != null && {
      baseSalary: { "@type": "MonetaryAmount", currency: "IDR", value: { "@type": "QuantitativeValue", minValue: f.penghasilanMin, maxValue: f.penghasilanMax ?? f.penghasilanMin, unitText: "MONTH" } },
    }),
  };
  const crumbs = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: "Formasi", item: `${SITE_URL}/formasi` },
      { name: f.instansi, item: SITE_URL + formasiUrl({ instansi: f.instansi }) },
      { name: f.namaJabatan, item: url },
    ].map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
  };
  return ldJson({ "@context": "https://schema.org", "@graph": [job, crumbs] });
}
