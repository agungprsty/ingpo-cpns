import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SearchForm } from "@/components/search-form";
import { getFilterOptions, getStats } from "@/lib/data";
import { formatDate, formatNumber } from "@/lib/format";

export default function Home() {
  return (
    <div className="space-y-8">
      <section className="space-y-2 pt-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Formasi CPNS & PPPK 2026 untuk jurusanmu</h1>
        <p className="max-w-2xl text-muted">
          Ketik jurusan dan umurmu, langsung lihat formasi yang bisa kamu lamar: instansi, lokasi, kuota, dan gaji.
          Data dari SSCASN BKN, diperbarui otomatis tiap 30 menit.
        </p>
      </section>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl border border-border bg-card" />}>
        <HomeData />
      </Suspense>
    </div>
  );
}

async function HomeData() {
  await connection(); // data DB hanya dibaca saat request, bukan saat build
  const [options, stats] = await Promise.all([getFilterOptions(), getStats()]);
  return (
    <>
      <SearchForm options={options} />
      <section className="grid grid-cols-3 gap-3 text-center">
        <Stat label="formasi" value={formatNumber(stats.baris)} />
        <Stat label="total kuota" value={formatNumber(stats.kuota)} />
        <Stat label="instansi" value={formatNumber(stats.instansi)} />
      </section>
      {stats.updatedAt && <p className="text-xs text-muted">Data diperbarui {formatDate(stats.updatedAt)}</p>}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Instansi</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {options.instansi.map((i) => (
            <li key={i.slug}>
              <Link href={`/instansi/${i.slug}`} className="flex justify-between rounded-lg border border-border bg-card px-4 py-3 text-sm hover:border-accent">
                <span>{i.nama}</span>
                <span className="text-muted">{formatNumber(i.jumlah)} kuota</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl border border-border bg-card p-4">
    <div className="text-2xl font-bold text-accent">{value}</div>
    <div className="text-xs text-muted">{label}</div>
  </div>
);
