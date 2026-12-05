import type { Metadata } from "next";
import { breadcrumbLd, ldJson, pageMeta, WEBSITE_ID } from "@/lib/seo";
import { connection } from "next/server";
import { Suspense } from "react";
import { ContactForm, SubscribeForm } from "@/components/forms";
import { getOptions } from "@/lib/data";
import { formatNumber, SITE_URL } from "@/lib/format";

export const metadata: Metadata = pageMeta({
  title: "Kontak",
  description: "Hubungi antiCPNS untuk koreksi data, saran, atau kerja sama. Untuk masalah akun SSCASN, hubungi Helpdesk SSCASN.",
  path: "/kontak",
});

const ROUTES = [
  { title: "Akun, lupa kata sandi, verifikasi, atau kendala pendaftaran", text: "Hanya bisa ditangani BKN melalui layanan resmi SSCASN.", href: "https://helpdesk-sscasn.bkn.go.id", cta: "Buka Helpdesk SSCASN" },
  { title: "Persyaratan, kuota, atau penempatan formasi tertentu", text: "Ditentukan instansi. Baca pengumuman resmi instansi di SSCASN.", href: "https://sscasn.bkn.go.id/daftar-formasi/", cta: "Daftar formasi SSCASN" },
  { title: "Data di antiCPNS keliru, saran fitur, atau pertanyaan tentang situs ini", text: "Kirim lewat formulir di bawah. Sertakan tautan formasi bila melaporkan data keliru.", href: "#form-kontak", cta: "Isi formulir", primary: true },
  { title: "Kerja sama atau pembuatan situs", text: "antiCPNS dikembangkan oleh bantubuat.web.id.", href: "https://bantubuat.web.id", cta: "Kunjungi bantubuat.web.id" },
];

async function SubscribeWithJurusan() {
  await connection();
  const opts = await getOptions();
  return <SubscribeForm id="sub-kontak" title="Langganan kabar CPNS" pendidikan={opts.pendidikan.map((o) => ({ value: o.value, label: o.value, meta: `${formatNumber(o.kursi)} kursi` }))} />;
}

const CONTACT_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ContactPage",
      name: "Kontak antiCPNS",
      url: `${SITE_URL}/kontak`,
      inLanguage: "id-ID",
      isPartOf: { "@id": WEBSITE_ID },
    },
    breadcrumbLd([["Beranda", "/"], ["Kontak", "/kontak"]]),
  ],
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(CONTACT_LD) }} />
      <section className="page-head">
        <div className="wrap">
          <h1>Kontak</h1>
          <p className="lede-sm">Sebelum mengirim pesan, pastikan tujuannya tepat. Kami bukan BKN, jadi tidak bisa membantu urusan akun atau pendaftaran SSCASN.</p>
        </div>
      </section>
      <section className="section alt" aria-labelledby="route-title">
        <div className="wrap">
          <h2 className="h reveal" id="route-title">Hubungi siapa?</h2>
          <ul className="routes" style={{ marginTop: 24 }}>
            {ROUTES.map((r, i) => {
              const external = r.href.startsWith("http");
              return (
                <li key={r.href} className="reveal" style={{ ["--i" as string]: i }}>
                  <div><h3>{r.title}</h3><p>{r.text}</p></div>
                  <a className={`btn ${r.primary ? "btn-primary" : "btn-secondary"}`} href={r.href} {...(external ? { target: "_blank", rel: "noopener" } : {})}>{r.cta}</a>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <section className="section" aria-labelledby="form-title">
        <div className="wrap contact-grid">
          <ContactForm />
          <div className="contact-side">
            <div className="sub-card"><Suspense fallback={null}><SubscribeWithJurusan /></Suspense></div>
          </div>
        </div>
      </section>
    </>
  );
}
