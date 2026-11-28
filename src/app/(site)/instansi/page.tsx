import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getInstansiSummaries, getStats, NEW_DAYS } from "@/lib/data";
import { formatGaji, formatNumber, pct } from "@/lib/format";
import { formasiUrl } from "@/lib/url";

export const metadata: Metadata = pageMeta({
  title: "Instansi yang membuka formasi CPNS 2026",
  description: "Daftar instansi yang membuka formasi CPNS 2026, urut dari kursi terbanyak, lengkap dengan jumlah formasi dan gaji. Data dari SSCASN.",
  path: "/instansi",
});

export default function Page() {
  return (
    <Suspense fallback={<section className="page-head"><div className="wrap"><h1>Instansi yang membuka formasi CPNS</h1></div></section>}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  await connection();
  const [list, stats] = await Promise.all([getInstansiSummaries(), getStats()]);
  const fresh = list.filter((s) => s.baru).length;
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>Instansi yang membuka formasi CPNS</h1>
          <p className="lede-sm">{list.length} instansi sudah mengunggah {formatNumber(stats.kursi)} kursi CPNS. Urut dari kursi terbanyak, ketuk instansi untuk melihat formasinya.</p>
          {fresh > 0 && <p className="new-note"><span className="new-tag">Baru</span> {fresh} instansi masuk dalam {NEW_DAYS} hari terakhir.</p>}
        </div>
      </section>
      <section className="rank-sec section" aria-label="Peringkat instansi">
        <div className="wrap">
          {/* label kolom untuk mata; pembaca layar mendapat satuan di tiap sel lewat .u */}
          <div className="rank-head" aria-hidden="true"><span>#</span><span>Instansi</span><span>Kursi</span><span>Bagian dari total</span><span>Formasi</span><span>Gaji per bulan</span></div>
          <ol className="rank-list">
            {list.map((s) => {
              const gaji = formatGaji(s.gmin, s.gmax);
              return (
                <li key={s.nama}>
                  <Link href={formasiUrl({ instansi: s.nama })}>
                    <span className="rk num">{s.rank}</span>
                    <span className="rk-name">{s.nama}{s.baru && <span className="new-tag">Baru</span>}</span>
                    <span className="rk-kursi"><b className="num">{formatNumber(s.kursi)}</b><span className="u"> kursi</span></span>
                    <span className="rk-pct num">{pct(s.kursi, stats.kursi)}<span className="u"> dari total</span></span>
                    <span className="rk-form">{formatNumber(s.formasi)}<span className="u"> formasi</span></span>
                    <span className="rk-gaji"><span className="u">Gaji </span>{gaji ?? "Tidak dicantumkan"}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </>
  );
}
