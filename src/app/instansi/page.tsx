import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { jenisLabel, JENIS_ORDER } from "@/lib/cpns";
import { getInstansiSummaries, getStats } from "@/lib/data";
import { formatGaji, formatNumber } from "@/lib/format";
import { formasiUrl } from "@/lib/url";

export const metadata: Metadata = {
  title: "Instansi yang membuka formasi CPNS 2026",
  description: "Bandingkan instansi yang membuka formasi CPNS 2026: jumlah kursi, jabatan terbanyak, gaji, dan jenis formasi.",
};

type Summary = Awaited<ReturnType<typeof getInstansiSummaries>>[number];

export default function Page() {
  return (
    <Suspense fallback={<section className="page-head"><div className="wrap"><h1>Instansi yang membuka formasi CPNS</h1></div></section>}>
      <Content />
    </Suspense>
  );
}

const pay = (s: Summary) => {
  const g = formatGaji(s.gmin, s.gmax);
  return g ? `${g} per bulan` : "Tidak dicantumkan";
};
const breakdown = (s: Summary) => JENIS_ORDER.map((j) => s.jenis.find((x) => x.jenis === j)).filter((x) => x !== undefined);

function Panel({ s, variant, total }: { s: Summary; variant: "center" | "split" | "mirror"; total: number }) {
  const facts = (
    <div className="facts-row">
      <p><span className="lbl-k">Jabatan terbanyak:</span> {s.topJabatan.jabatan}, {formatNumber(s.topJabatan.kursi)} kursi</p>
      <p><span className="lbl-k">Gaji:</span> {pay(s)}</p>
    </div>
  );
  const parts = (
    <>
      <p className="rank">Peringkat {s.rank} dari {total} instansi</p>
      <h2 id={`p-${s.slug}`}>{s.nama}</h2>
      <p className="sub">{formatNumber(s.formasi)} formasi</p>
    </>
  );
  const bd = <p className="breakdown">{breakdown(s).map((j) => <span key={j.jenis}><b>{formatNumber(j.kursi)}</b> {jenisLabel(j.jenis).toLowerCase()}</span>)}</p>;
  const actions = (
    <div className="actions">
      <Link className="btn btn-primary" href={formasiUrl({ instansi: s.nama })}>Lihat formasi</Link>
      <Link className="btn btn-secondary" href={`/formasi/${s.topId}`}>Formasi terbesar</Link>
    </div>
  );
  if (variant === "center") {
    return (
      <section className="panel panel-center alt" aria-labelledby={`p-${s.slug}`}>
        <div className="wrap reveal">
          {parts}
          <span className="big num" data-count={s.kursi}>{formatNumber(s.kursi)}</span>
          <span className="big-unit">kursi CPNS</span>
          {bd}{facts}{actions}
        </div>
      </section>
    );
  }
  return (
    <section className={`panel panel-split ${variant === "mirror" ? "panel-mirror" : "on-panel"}`} aria-labelledby={`p-${s.slug}`}>
      <div className="wrap">
        <div className="big-col reveal"><span className="big num" data-count={s.kursi}>{formatNumber(s.kursi)}</span><span className="big-unit">kursi CPNS</span></div>
        <div className="reveal" style={{ ["--i" as string]: 1 }}>{parts}{bd}{facts}{actions}</div>
      </div>
    </section>
  );
}

async function Content() {
  await connection();
  const [list, stats] = await Promise.all([getInstansiSummaries(), getStats()]);
  const top = list.slice(0, 3), rest = list.slice(3);
  const top3 = top.reduce((n, s) => n + s.kursi, 0);
  const variants = ["center", "split", "mirror"] as const;
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>Instansi yang membuka formasi CPNS</h1>
          <p className="lede-sm">{list.length} instansi sudah mengunggah {formatNumber(stats.kursi)} kursi CPNS. Tiga teratas menyediakan {formatNumber(top3)} kursi, atau {Math.round((top3 / stats.kursi) * 100)}% dari total.</p>
        </div>
      </section>
      {top.map((s, i) => <Panel key={s.nama} s={s} variant={variants[i]} total={list.length} />)}
      {rest.length > 0 && (
        <section className="others alt" aria-labelledby="others-title">
          <div className="wrap">
            <h2 id="others-title" className="h reveal">Instansi lainnya</h2>
            <ul>
              {rest.map((s) => (
                <li key={s.nama} className="inst-card">
                  <div><h3>{s.nama}</h3><p className="muted">Peringkat {s.rank}, {formatNumber(s.formasi)} formasi</p></div>
                  <p><span className="num">{formatNumber(s.kursi)}</span> <span className="muted">kursi</span></p>
                  <div className="muted"><p>Jabatan terbanyak: {s.topJabatan.jabatan}, {formatNumber(s.topJabatan.kursi)} kursi</p><p>Gaji: {pay(s)}</p></div>
                  <Link className="btn btn-secondary" href={formasiUrl({ instansi: s.nama })}>Lihat formasi</Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
