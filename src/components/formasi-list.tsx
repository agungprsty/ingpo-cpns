import Link from "next/link";
import type { searchFormasi, SearchParams } from "@/lib/data";
import { formatGaji, formatNumber } from "@/lib/format";

type Result = Awaited<ReturnType<typeof searchFormasi>>;

export function FormasiList({ result, params, basePath }: { result: Result; params: SearchParams; basePath: string }) {
  const { rows, total, page, pages } = result;
  if (!rows.length) {
    return <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted">Tidak ada formasi yang cocok. Coba longgarkan filter.</p>;
  }
  const href = (p: number) => {
    const qs = new URLSearchParams({ ...params, page: String(p) } as Record<string, string>);
    return `${basePath}?${qs}`;
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">{formatNumber(total)} formasi ditemukan</p>
      <ul className="space-y-3">
        {rows.map((f) => {
          const gaji = formatGaji(f.penghasilanMin, f.penghasilanMax);
          return (
            <li key={f.id}>
              <Link href={`/formasi/${f.id}`} className="block rounded-xl border border-border bg-card p-4 transition hover:border-accent">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold leading-snug">
                      {f.namaJabatan}
                      {f.isNew && <span className="ml-2 rounded bg-accent-soft px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase text-accent">Baru</span>}
                    </h3>
                    <p className="text-sm text-muted">{f.instansi} · {f.lokasiFormasi}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-xl font-bold text-accent">{formatNumber(f.jumlah)}</div>
                    <div className="text-[10px] uppercase text-muted">kuota</div>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                  <Tag>{f.jenisPengadaan}</Tag>
                  {f.jenisFormasi !== "UMUM" && <Tag>{f.jenisFormasi}</Tag>}
                  {gaji && <Tag>{gaji}</Tag>}
                </div>
                {f.pendidikan.length > 0 && (
                  <p className="mt-2 line-clamp-2 text-xs text-muted">{f.pendidikan.join(" · ")}</p>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      {pages > 1 && (
        <nav className="flex items-center justify-between pt-2 text-sm" aria-label="Halaman">
          {page > 1 ? <Link href={href(page - 1)} className="text-accent">← Sebelumnya</Link> : <span />}
          <span className="text-muted">Halaman {page} dari {pages}</span>
          {page < pages ? <Link href={href(page + 1)} className="text-accent">Berikutnya →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}

const Tag = ({ children }: { children: React.ReactNode }) => (
  <span className="rounded-full border border-border px-2 py-0.5">{children}</span>
);
