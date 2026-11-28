import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminHead, RangeTabs, StatList, targetLabel } from "@/components/admin-ui";
import { parseRange, topClicks } from "@/lib/analytics-data";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Klik" };

export default function Page({ searchParams }: PageProps<"/admin/klik">) {
  return <Suspense fallback={<AdminHead title="Klik" />}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: Pick<PageProps<"/admin/klik">, "searchParams">) {
  await connection();
  await requireAdmin();
  const range = parseRange((await searchParams).r);
  const clicks = await topClicks(range, 100);
  return (
    <>
      <AdminHead title="Klik"><p className="lede-sm">Tautan dan tombol yang paling sering diklik di situs. Isi kolom formulir tidak pernah dicatat.</p></AdminHead>
      <RangeTabs range={range} path="/admin/klik" />
      <StatList title="Tautan dan tombol" unit="klik" empty="Belum ada klik dalam rentang ini."
        rows={clicks.map((r) => ({ key: `${r.label}|${r.target}`, label: r.label, sub: `Ke ${targetLabel(r.target)}`, n: r.n, visitors: r.visitors }))} />
    </>
  );
}
