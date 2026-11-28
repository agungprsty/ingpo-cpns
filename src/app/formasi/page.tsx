import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { FormasiList } from "@/components/formasi-list";
import { SearchForm } from "@/components/search-form";
import { getFilterOptions, parseSearchParams, searchFormasi } from "@/lib/data";

export async function generateMetadata({ searchParams }: PageProps<"/formasi">): Promise<Metadata> {
  const p = parseSearchParams(await searchParams);
  const title = p.pendidikan ? `Formasi CPNS 2026 untuk ${p.pendidikan}` : "Cari Formasi CPNS & PPPK 2026";
  return { title, alternates: { canonical: "/formasi" } };
}

export default function Page(props: PageProps<"/formasi">) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Cari Formasi</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl border border-border bg-card" />}>
        <Results searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/formasi">, "searchParams">) {
  const params = parseSearchParams(await searchParams);
  await connection();
  const [options, result] = await Promise.all([getFilterOptions(), searchFormasi(params)]);
  return (
    <>
      <SearchForm options={options} values={params} />
      <FormasiList result={result} params={params} basePath="/formasi" />
    </>
  );
}
