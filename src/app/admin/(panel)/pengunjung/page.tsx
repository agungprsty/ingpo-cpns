import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminHead, pageLabel, RangeTabs, StatList } from "@/components/admin-ui";
import { getOverview, parseRange, topJurusan, topPages, topReferrers } from "@/lib/analytics-data";
import { requireAdmin } from "@/lib/auth";
import { formasiUrl } from "@/lib/url";

export const metadata: Metadata = { title: "Pengunjung" };
const DEVICE: Record<string, string> = { mobile: "Ponsel", desktop: "Desktop" };

export default function Page({ searchParams }: PageProps<"/admin/pengunjung">) {
  return <Suspense fallback={<AdminHead title="Pengunjung" />}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: Pick<PageProps<"/admin/pengunjung">, "searchParams">) {
  await connection();
  await requireAdmin();
  const range = parseRange((await searchParams).r);
  const [pages, refs, jur, o] = await Promise.all([topPages(range, 100), topReferrers(range, 50), topJurusan(range, 50), getOverview(range)]);
  return (
    <>
      <AdminHead title="Pengunjung"><p className="lede-sm">Halaman yang dibuka, asal kunjungan, perangkat, dan jurusan yang paling sering dicari.</p></AdminHead>
      <RangeTabs range={range} path="/admin/pengunjung" />
      <div className="stat-grid two">
        <StatList title="Halaman" unit="tampilan" empty="Belum ada kunjungan." rows={pages.map((r) => ({ key: r.key, label: pageLabel(r.key), sub: r.key, n: r.n, visitors: r.visitors }))} />
        <div className="stack">
          <StatList title="Sumber kunjungan" unit="kunjungan" empty="Belum ada data sumber kunjungan."
            rows={refs.map((r) => ({ key: r.key, label: r.key === "langsung" ? "Langsung atau tanpa perujuk" : r.key, n: r.n, visitors: r.visitors }))} />
          <StatList title="Perangkat" unit="pengunjung" empty="Belum ada data perangkat." rows={o.devices.map((r) => ({ key: r.device, label: DEVICE[r.device] ?? r.device, n: r.visitors }))} />
          <StatList title="Jurusan paling dicari" unit="pencarian" empty="Belum ada pencarian jurusan."
            rows={jur.map((r) => ({ key: r.key, label: r.key, href: formasiUrl({ pendidikan: r.key }), n: r.n, visitors: r.visitors }))} />
        </div>
      </div>
    </>
  );
}
