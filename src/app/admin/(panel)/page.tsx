import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminHead, BarChart, dayLabel, delta, KpiTiles, pageLabel, RangeTabs, StatList, targetLabel } from "@/components/admin-ui";
import { getDashboard } from "@/lib/admin-data";
import { getOverview, parseRange, topClicks, topInstansi, topPages } from "@/lib/analytics-data";
import { requireAdmin } from "@/lib/auth";
import { formasiUrl } from "@/lib/url";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page({ searchParams }: PageProps<"/admin">) {
  return <Suspense fallback={<AdminHead title="Dashboard"><p className="lede-sm">Memuat data…</p></AdminHead>}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  await connection();
  await requireAdmin();
  const range = parseRange((await searchParams).r);
  const [o, pages, ins, clicks, d] = await Promise.all([getOverview(range), topPages(range, 5), topInstansi(range, 5), topClicks(range, 5), getDashboard()]);
  const mobile = o.devices.find((x) => x.device === "mobile")?.visitors ?? 0;
  const allDev = o.devices.reduce((n, x) => n + x.visitors, 0);
  return (
    <>
      <AdminHead title="Dashboard">
        <p className={`health ${d.health.level}`}>{d.health.title}</p>
        <p className="lede-sm">Data SSCASN {d.lastOk?.finishedAt ? `terakhir sukses ${d.minutesSinceOk! < 60 ? `${d.minutesSinceOk} menit` : `${Math.round(d.minutesSinceOk! / 60)} jam`} lalu` : "belum pernah diambil"}. <Link className="admin-inbox-link" href="/admin/data">Kelola data</Link></p>
      </AdminHead>
      <RangeTabs range={range} path="/admin" />
      <KpiTiles items={[
        { label: "pengunjung unik", value: formatNumber(o.now.visitors), note: delta(o.now.visitors, o.prev.visitors) },
        { label: "tampilan halaman", value: formatNumber(o.now.views), note: delta(o.now.views, o.prev.views) },
        { label: "klik", value: formatNumber(o.now.clicks), note: delta(o.now.clicks, o.prev.clicks) },
        { label: "pesan belum ditangani", value: formatNumber(d.unread), href: "/admin/pesan" },
      ]} />
      {allDev > 0 && <p className="note">{Math.round((mobile / allDev) * 100)}% pengunjung memakai ponsel.</p>}
      <div className="chart-grid">
        <BarChart title={`Pengunjung unik per hari, ${range} hari terakhir`} unit="pengunjung" empty="Belum ada kunjungan tercatat dalam rentang ini." every={range <= 7 ? 1 : range <= 30 ? 3 : 10}
          data={o.perDay.map((x) => ({ key: x.day, label: dayLabel(x.day), short: dayLabel(x.day).split(" ")[0], value: x.visitors }))} />
        <BarChart title="Tampilan halaman menurut jam, WIB" unit="tampilan" empty="Belum ada kunjungan tercatat dalam rentang ini." every={3}
          data={o.perHour.map((x) => ({ key: String(x.hour), label: `Pukul ${String(x.hour).padStart(2, "0")}.00`, short: String(x.hour), value: x.views }))} />
      </div>
      <div className="stat-grid">
        <StatList title="Halaman teratas" unit="tampilan" empty="Belum ada kunjungan." more={{ href: `/admin/pengunjung?r=${range}`, label: "Semua halaman dan sumber" }}
          rows={pages.map((r) => ({ key: r.key, label: pageLabel(r.key), n: r.n, visitors: r.visitors }))} />
        <StatList title="Instansi paling ramai dilihat" unit="tampilan" empty="Belum ada kunjungan ke formasi instansi." more={{ href: `/admin/instansi?r=${range}`, label: "Semua instansi dan formasi" }}
          rows={ins.map((r) => ({ key: r.key, label: r.key, href: formasiUrl({ instansi: r.key }), n: r.n, visitors: r.visitors }))} />
        <StatList title="Klik teratas" unit="klik" empty="Belum ada klik." more={{ href: `/admin/klik?r=${range}`, label: "Semua klik" }}
          rows={clicks.map((r) => ({ key: `${r.label}|${r.target}`, label: r.label, sub: targetLabel(r.target), n: r.n, visitors: r.visitors }))} />
      </div>
    </>
  );
}
