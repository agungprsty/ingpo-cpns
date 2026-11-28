import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getFormasi, type FormasiDetail } from "@/lib/data";
import { formatDate, formatGaji, formatNumber, SITE_URL, SSCASN_URL } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/formasi/[id]">): Promise<Metadata> {
  const f = await getFormasi((await params).id);
  if (!f) return { title: "Formasi tidak ditemukan" };
  return {
    title: `${f.namaJabatan} — ${f.instansi} (${f.lokasiFormasi})`,
    description: `Formasi ${f.jenisPengadaan} ${f.namaJabatan} di ${f.instansi}, ${f.lokasiFormasi}. Kuota ${f.jumlah}. ${
      f.pendidikan.length ? "Pendidikan: " + f.pendidikan.slice(0, 5).join(", ") + "." : ""
    }`,
    alternates: { canonical: `/formasi/${f.id}` },
  };
}

export default function Page({ params }: PageProps<"/formasi/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl border border-border bg-card" />}>
      {params.then(({ id }) => <Detail id={id} />)}
    </Suspense>
  );
}

async function Detail({ id }: { id: string }) {
  const f = await getFormasi(id);
  if (!f) notFound();
  const gaji = formatGaji(f.penghasilanMin, f.penghasilanMax);
  const usia = f.usiaMin != null || f.usiaMax != null ? `${f.usiaMin ?? "?"} – ${f.usiaMax ?? "?"} tahun` : null;

  return (
    <article className="space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(f) }} />
      <div className="space-y-1">
        <Link href={`/instansi/${f.instansiSlug}`} className="text-sm text-accent">{f.instansi}</Link>
        <h1 className="text-2xl font-bold leading-tight">{f.namaJabatan}</h1>
        <p className="text-muted">{f.lokasiFormasi}</p>
        {!f.isActive && <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900">Formasi ini sudah tidak tercantum di SSCASN.</p>}
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Info label="Kuota" value={formatNumber(f.jumlah)} />
        <Info label="Jenis pengadaan" value={f.jenisPengadaan} />
        <Info label="Jenis formasi" value={f.jenisFormasi} />
        <Info label="Batas usia" value={usia ?? "Tidak dicantumkan"} />
        <Info label="Penghasilan" value={gaji ?? "Tidak dicantumkan"} wide />
        <Info label="Wajib STR" value={f.isButuhStr ? "Ya" : "Tidak dicantumkan"} />
        <Info label="Seleksi" value={f.namaEvent} />
      </dl>

      <Section title="Kualifikasi pendidikan">
        {f.pendidikan.length ? (
          <ul className="flex flex-wrap gap-2">
            {f.pendidikan.map((p) => (
              <li key={p}>
                <Link href={`/formasi?pendidikan=${encodeURIComponent(p)}`} className="block rounded-full border border-border bg-card px-3 py-1 text-sm hover:border-accent">{p}</Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Tidak dicantumkan di data SSCASN. Cek pengumuman resmi instansi.</p>
        )}
      </Section>

      {f.jobdesc && (
        <Section title="Uraian tugas">
          <p className="whitespace-pre-line text-sm">{f.jobdesc}</p>
        </Section>
      )}

      {f.persyaratan.length > 0 && (
        <Section title="Dokumen persyaratan">
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {f.persyaratan.map((p, i) => (
              <li key={i}>{p.nama}{p.mandatory ? "" : <span className="text-muted"> (opsional)</span>}</li>
            ))}
          </ol>
        </Section>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
        <a href={SSCASN_URL} target="_blank" rel="noopener" className="rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white dark:text-slate-900">
          Daftar di SSCASN (resmi) ↗
        </a>
        <span className="text-xs text-muted">Terakhir dicek {formatDate(f.lastSeenAt)} · kode jabatan {f.jabatanKode}</span>
      </div>
    </article>
  );
}

function jsonLd(f: FormasiDetail) {
  const data = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: f.namaJabatan,
    description: f.jobdesc || `Formasi ${f.jenisPengadaan} ${f.namaJabatan} di ${f.instansi}, ${f.lokasiFormasi}.`,
    datePosted: new Date(f.firstSeenAt).toISOString().slice(0, 10),
    employmentType: "FULL_TIME",
    hiringOrganization: { "@type": "GovernmentOrganization", name: f.instansi },
    jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: f.lokasiFormasi, addressCountry: "ID" } },
    totalJobOpenings: f.jumlah,
    url: `${SITE_URL}/formasi/${f.id}`,
    ...(f.penghasilanMin != null && {
      baseSalary: {
        "@type": "MonetaryAmount",
        currency: "IDR",
        value: { "@type": "QuantitativeValue", minValue: f.penghasilanMin, maxValue: f.penghasilanMax ?? f.penghasilanMin, unitText: "MONTH" },
      },
    }),
  };
  return JSON.stringify(data).replace(/</g, "\\u003c"); // cegah </script> injection dari data sumber
}

const Info = ({ label, value, wide }: { label: string; value: string; wide?: boolean }) => (
  <div className={`rounded-xl border border-border bg-card p-3 ${wide ? "col-span-2" : ""}`}>
    <dt className="text-xs text-muted">{label}</dt>
    <dd className="text-sm font-medium">{value}</dd>
  </div>
);

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-2">
    <h2 className="text-lg font-semibold">{title}</h2>
    {children}
  </section>
);
