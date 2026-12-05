import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PelamarUpdateForm, ScrapeNow } from "@/components/admin";
import { AdminHead, BarChart, dayLabel } from "@/components/admin-ui";
import { getDashboard } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { formatNumber, formatSnapshot, pct } from "@/lib/format";

export const metadata: Metadata = { title: "Data dan scraper" };

export default function Page() {
  return <Suspense fallback={<AdminHead title="Data dan scraper"><p className="lede-sm">Memuat data…</p></AdminHead>}><Content /></Suspense>;
}

const short = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(d) : "-";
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
      <AdminHead title="Data dan scraper">
        <p className={`health ${d.health.level}`}>{d.health.title}</p>
        <p className="lede-sm">
          {d.lastOk?.finishedAt ? `Terakhir sukses ${agoText}, ${formatSnapshot(d.lastOk.finishedAt)}. ` : "Belum ada data dari SSCASN. "}
          {d.okRate.total > 0 && `${d.okRate.ok} dari ${d.okRate.total} scrape terakhir sukses.`}
          {d.runs[0] && d.runs[0].status !== "ok" && d.runs[0].error && ` Galat terakhir: ${d.runs[0].error}`}
        </p>
        <div className="admin-actions">
          <ScrapeNow />
        </div>
      </AdminHead>

      <section className="admin-sec" aria-labelledby="chg-title">
        <h2 className="h" id="chg-title">Perubahan data CPNS</h2>
        <dl className="admin-stats">
          <div><dt>formasi aktif</dt><dd className="num">{formatNumber(cpns?.formasi ?? 0)}</dd></div>
          <div><dt>kursi</dt><dd className="num">{formatNumber(cpns?.kursi ?? 0)}</dd></div>
          <div><dt>formasi baru 24 jam</dt><dd className="num">{formatNumber(d.fresh.h24)}</dd></div>
          <div><dt>formasi baru 7 hari</dt><dd className="num">{formatNumber(d.fresh.d7)}</dd></div>
          <div><dt>dinonaktifkan karena hilang dari SSCASN</dt><dd className="num">{formatNumber(d.nonaktif)}</dd></div>
        </dl>
        <BarChart title="Formasi CPNS baru per hari, 14 hari terakhir" unit="formasi baru" every={2}
          data={d.perDay.map((x) => ({ key: x.hari, label: dayLabel(x.hari), short: dayLabel(x.hari).split(" ")[0], value: x.formasi }))} />
      </section>

      <section className="admin-sec" aria-labelledby="pelamar-title">
        <h2 className="h" id="pelamar-title">Data pelamar BKN</h2>
        <p className="h-sub">
          {d.pelamarHist[0]
            ? `Snapshot aktif: ${d.pelamarHist[0].as_of_label}, ${formatNumber(d.pelamarHist[0].pelamar)} pelamar, ${formatNumber(d.pelamarHist[0].submit)} submit di ${d.pelamarHist[0].instansi} instansi.`
            : "Belum ada snapshot data pelamar BKN tersimpan."}
        </p>
        <PelamarUpdateForm />
      </section>

      <section className="admin-sec" aria-labelledby="runs-title">
        <h2 className="h" id="runs-title">Riwayat scrape</h2>
        <p className="h-sub">15 run terakhir. Cron di server menjalankan scrape tiap jam.</p>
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
      </section>

      <section className="admin-sec" aria-labelledby="ins-title">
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
      </section>

      <section className="admin-sec admin-two" aria-labelledby="q-title">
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
      </section>
    </>
  );
}
