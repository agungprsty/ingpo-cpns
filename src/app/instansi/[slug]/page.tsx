import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { FormasiList } from "@/components/formasi-list";
import { getFilterOptions, parseSearchParams, searchFormasi } from "@/lib/data";
import { formatNumber } from "@/lib/format";

async function findInstansi(slug: string) {
  return (await getFilterOptions()).instansi.find((i) => i.slug === slug);
}

export async function generateMetadata({ params }: PageProps<"/instansi/[slug]">): Promise<Metadata> {
  const i = await findInstansi((await params).slug);
  if (!i) return { title: "Instansi tidak ditemukan" };
  return {
    title: `Formasi CPNS & PPPK 2026 ${i.nama}`,
    description: `${formatNumber(i.baris)} formasi dengan total kuota ${formatNumber(i.jumlah)} di ${i.nama}. Cek jabatan, lokasi, pendidikan, dan gaji.`,
    alternates: { canonical: `/instansi/${(await params).slug}` },
  };
}

export default function Page(props: PageProps<"/instansi/[slug]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl border border-border bg-card" />}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: PageProps<"/instansi/[slug]">) {
  const { slug } = await params;
  const page = parseSearchParams(await searchParams).page;
  await connection();
  const inst = await findInstansi(slug);
  if (!inst) notFound();
  const result = await searchFormasi({ instansi: slug, page });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{inst.nama}</h1>
        <p className="text-muted">{formatNumber(inst.baris)} formasi · total kuota {formatNumber(inst.jumlah)}</p>
      </div>
      <FormasiList result={result} params={page ? { page } : {}} basePath={`/instansi/${slug}`} />
    </div>
  );
}
