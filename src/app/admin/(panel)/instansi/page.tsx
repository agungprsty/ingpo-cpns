import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminHead, RangeTabs, StatList } from "@/components/admin-ui";
import { parseRange, topFormasi, topInstansi } from "@/lib/analytics-data";
import { requireAdmin } from "@/lib/auth";
import { formasiUrl } from "@/lib/url";

export const metadata: Metadata = { title: "Instansi" };

export default function Page({ searchParams }: PageProps<"/admin/instansi">) {
  return <Suspense fallback={<AdminHead title="Instansi" />}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: Pick<PageProps<"/admin/instansi">, "searchParams">) {
  await connection();
  await requireAdmin();
  const range = parseRange((await searchParams).r);
  const [ins, fm] = await Promise.all([topInstansi(range, 100), topFormasi(range, 50)]);
  return (
    <>
      <AdminHead title="Instansi"><p className="lede-sm">Dihitung dari kunjungan ke halaman detail formasi dan pencarian yang disaring per instansi.</p></AdminHead>
      <RangeTabs range={range} path="/admin/instansi" />
      <div className="stat-grid two">
        <StatList title="Instansi paling ramai dilihat" unit="tampilan" empty="Belum ada kunjungan ke formasi instansi."
          rows={ins.map((r) => ({ key: r.key, label: r.key, href: formasiUrl({ instansi: r.key }), n: r.n, visitors: r.visitors }))} />
        <StatList title="Formasi paling sering dibuka" unit="tampilan" empty="Belum ada formasi yang dibuka."
          rows={fm.map((r) => ({ key: r.id, label: r.jabatan, sub: r.instansi, href: `/formasi/${r.id}`, n: r.n, visitors: r.visitors }))} />
      </div>
    </>
  );
}
