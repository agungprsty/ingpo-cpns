import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ScrapeNow } from "@/components/admin";
import { getDashboard, type Dashboard } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { formatNumber, formatSnapshot, pct } from "@/lib/format";
import { logoutAction } from "./actions";

// template di admin/layout tidak berlaku untuk page di segmen yang sama
export const metadata: Metadata = { title: { absolute: "Dashboard | Admin ingpo-cpns" } };

export default function Page() {
  return (
    <Suspense fallback={<section className="page-head"><div className="wrap"><h1>Dashboard</h1><p className="lede-sm">Memuat data…</p></div></section>}>
      <Content />
    </Suspense>
  );
}

const short = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(d) : "-";
const dayLabel = (iso: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso));
const STATUS: Record<string, string> = { ok: "Sukses", error: "Gagal", aborted: "Dibatalkan", running: "Berjalan" };

async function Content() {
  await connection();
  await requireAdmin(); // tanpa sesi sah: dialihkan ke /admin/login
  const d = await getDashboard();
  const cpns = d.pengadaan.find((p) => p.pengadaan === "CPNS");
  const ago = d.minutesSinceOk;
  const agoText = ago === null ? "" : ago < 60 ? `${ago} menit lalu` : `${Math.round(ago / 60)} jam lalu`;
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>Dashboard</h1>
          <p className={`health ${d.health.level}`}>{d.health.title}</p>
          <p className="lede-sm">
            {d.lastOk?.finishedAt ? `Terakhir sukses ${agoText}, ${formatSnapshot(d.lastOk.finishedAt)}. ` : "Belum ada data dari SSCASN. "}
            {d.okRate.total > 0 && `${d.okRate.ok} dari ${d.okRate.total} scrape terakhir sukses.`}
            {d.runs[0] && d.runs[0].status !== "ok" && d.runs[0].error && ` Galat terakhir: ${d.runs[0].error}`}
          </p>
          <div className="admin-actions">
            <ScrapeNow />
            <form action={logoutAction}><button className="btn btn-secondary" type="submit">Keluar</button></form>
          </div>
        </div>
      </section>

      <section className="section alt" aria-labelledby="chg-title">
        <div className="wrap">
          <h2 className="h" id="chg-title">Perubahan data CPNS</h2>
          <dl className="admin-stats">
            <div><dt>formasi aktif</dt><dd className="num">{formatNumber(cpns?.formasi ?? 0)}</dd></div>
            <div><dt>kursi</dt><dd className="num">{formatNumber(cpns?.kursi ?? 0)}</dd></div>
            <div><dt>formasi baru 24 jam</dt><dd className="num">{formatNumber(d.fresh.h24)}</dd></div>
            <div><dt>formasi baru 7 hari</dt><dd className="num">{formatNumber(d.fresh.d7)}</dd></div>
            <div><dt>dinonaktifkan karena hilang dari SSCASN</dt><dd className="num">{formatNumber(d.nonaktif)}</dd></div>
          </dl>
          <DailyChart data={d.perDay} />
        </div>
      </section>

      <section className="section" aria-labelledby="runs-title">
        <div className="wrap">
          <h2 className="h" id="runs-title">Riwayat scrape</h2>
          <p className="h-sub">15 run terakhir. Cron di server menjalankan scrape tiap 30 menit.</p>
          <div className="table-scroll" style={{ marginTop: 16 }}>
            <table className="rules-table">
              <thead><tr><th scope="col">Waktu</th><th scope="col">Status</th><th scope="col">Durasi</th><th scope="col">Diambil</th><th scope="col">Baru</th><th scope="col">Diperbarui</th><th scope="col">Dinonaktifkan</th></tr></thead>
              <tbody>
                {d.runs.map((r) => (
                  <tr key={r.id}>
                    <td>{short(r.startedAt)}</td>
                    <td data-label="Status"><span className={`run-status ${r.status}`}>{STATUS[r.status] ?? r.status}</span>{r.error && <span className="cell-sub">{r.error}</span>}</td>
                    <td data-label="Durasi">{r.durationS === null ? "-" : `${r.durationS} detik`}</td>
                    <td data-label="Diambil">{r.fetched == null ? "-" : formatNumber(r.fetched)}</td>
                    <td data-label="Baru">{r.inserted == null ? "-" : formatNumber(r.inserted)}</td>
                    <td data-label="Diperbarui">{r.updated == null ? "-" : formatNumber(r.updated)}</td>
                    <td data-label="Dinonaktifkan">{r.deactivated == null ? "-" : formatNumber(r.deactivated)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section alt" aria-labelledby="ins-title">
        <div className="wrap">
          <h2 className="h" id="ins-title">Cakupan per instansi</h2>
          <p className="h-sub">Formasi CPNS aktif per instansi, urut dari kursi terbanyak.</p>
          <div className="table-scroll" style={{ marginTop: 16 }}>
            <table className="rules-table">
              <thead><tr><th scope="col">Instansi</th><th scope="col">Formasi</th><th scope="col">Kursi</th><th scope="col">Baru 24 jam</th></tr></thead>
              <tbody>
                {d.perIns.map((i) => (
                  <tr key={i.instansi}><td>{i.instansi}</td><td data-label="Formasi">{formatNumber(i.formasi)}</td><td data-label="Kursi">{formatNumber(i.kursi)}</td><td data-label="Baru 24 jam">{formatNumber(i.baru)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="q-title">
        <div className="wrap admin-two">
          <div>
            <h2 className="h" id="q-title">Kelengkapan data CPNS</h2>
            <p className="h-sub">Kolom yang kosong dari SSCASN. Bukan galat scraper, tetapi memengaruhi tampilan di situs.</p>
            <ul className="quality">
              {([["tanpa_jurusan", "Tanpa daftar jurusan"], ["tanpa_gaji", "Tanpa gaji"], ["tanpa_usia", "Tanpa batas usia"], ["tanpa_tugas", "Tanpa uraian tugas"]] as const).map(([k, label]) => (
                <li key={k}>
                  <span>{label}</span>
                  <span className="num">{formatNumber(d.quality[k])}</span>
                  <span className="muted">{d.quality.total ? pct(d.quality[k], d.quality.total) : "0%"}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="h">Data tersimpan</h2>
            <p className="h-sub">Semua jenis pengadaan yang diambil scraper. Situs publik hanya menampilkan CPNS.</p>
            <ul className="quality">
              {d.pengadaan.map((p) => <li key={p.pengadaan}><span>{p.pengadaan}</span><span className="num">{formatNumber(p.formasi)}</span><span className="muted">{formatNumber(p.kursi)} kursi</span></li>)}
              <li><span>Ukuran database</span><span className="num">{d.dbSize}</span><span /></li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}

// Satu seri, satu warna aksen; tooltip saat disentuh/difokus; tabel sebagai alternatif aksesibel.
function DailyChart({ data }: { data: Dashboard["perDay"] }) {
  const max = Math.max(1, ...data.map((x) => x.formasi));
  const peak = data.reduce((a, b) => (b.formasi > a.formasi ? b : a), data[0]);
  const total = data.reduce((n, x) => n + x.formasi, 0);
  return (
    <figure className="chart">
      <figcaption className="chart-title">Formasi CPNS baru per hari, 14 hari terakhir</figcaption>
      <div className="bars">
        {data.map((x, i) => {
          const edge = i < 3 ? "start" : i > data.length - 4 ? "end" : "";
          return (
            <div key={x.hari} className="bar-col" data-edge={edge} tabIndex={0} role="img" aria-label={`${dayLabel(x.hari)}: ${formatNumber(x.formasi)} formasi baru`} style={{ ["--h" as string]: x.formasi / max }}>
              <span className="bar" />
              {x === peak && x.formasi > 0 && <span className="bar-val num" aria-hidden="true">{formatNumber(x.formasi)}</span>}
              <span className="tip" aria-hidden="true">{dayLabel(x.hari)}: {formatNumber(x.formasi)} formasi</span>
            </div>
          );
        })}
      </div>
      <div className="x-labels" aria-hidden="true">
        {data.map((x, i) => <span key={x.hari}>{i % 2 === 0 || i === data.length - 1 ? dayLabel(x.hari).split(" ")[0] : ""}</span>)}
      </div>
      <p className="note">Total {formatNumber(total)} formasi baru dalam 14 hari. {dayLabel(data[0].hari)} sampai {dayLabel(data[data.length - 1].hari)}.</p>
      <details className="chart-table">
        <summary>Lihat sebagai tabel</summary>
        <table className="rules-table">
          <thead><tr><th scope="col">Tanggal</th><th scope="col">Formasi baru</th></tr></thead>
          <tbody>{data.map((x) => <tr key={x.hari}><td>{dayLabel(x.hari)}</td><td data-label="Formasi baru">{formatNumber(x.formasi)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
