import Link from "next/link";
import { PAGE_LABEL, RANGES, type Range } from "@/lib/analytics-data";
import { formatNumber } from "@/lib/format";

// Komponen tampilan dashboard admin (server). Satu warna aksen; teks memakai warna teks, bukan warna seri.

export function RangeTabs({ range, path }: { range: Range; path: string }) {
  return (
    <nav className="range-tabs" aria-label="Rentang waktu">
      {RANGES.map((r) => <Link key={r} href={`${path}?r=${r}`} aria-current={r === range ? "page" : undefined}>{r} hari</Link>)}
    </nav>
  );
}

/** Perubahan dibanding periode sebelumnya, dalam kata-kata. */
export function delta(now: number, prev: number) {
  if (!prev) return now ? "belum ada data pembanding" : "";
  const d = Math.round(((now - prev) / prev) * 100);
  return d === 0 ? "sama dengan periode sebelumnya" : `${d > 0 ? "naik" : "turun"} ${Math.abs(d)}% dari periode sebelumnya`;
}

export type Kpi = { label: string; value: string; note?: string; href?: string };
export function KpiTiles({ items }: { items: Kpi[] }) {
  return (
    <dl className="kpis">
      {items.map((k) => (
        <div key={k.label}>
          <dt>{k.label}</dt>
          <dd className="num">{k.href ? <Link href={k.href}>{k.value}</Link> : k.value}</dd>
          {k.note && <dd className="kpi-note">{k.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

export type Bar = { key: string; label: string; short: string; value: number };
/** Grafik batang satu seri: tooltip saat disorot/difokus, label nilai hanya di puncak, tabel sebagai alternatif. */
export function BarChart({ title, data, unit, every = 1, empty = "Belum ada data dalam rentang ini." }: { title: string; data: Bar[]; unit: string; every?: number; empty?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const peak = data.reduce((a, b) => (b.value > a.value ? b : a), data[0]);
  const total = data.reduce((n, d) => n + d.value, 0);
  const n = data.length;
  return (
    <figure className="chart">
      <figcaption className="chart-title">{title}</figcaption>
      <div className="bars" style={{ ["--n" as string]: n }} data-dense={n > 40 ? "" : undefined}>
        {data.map((d, i) => (
          <div key={d.key} className="bar-col" data-edge={i < n * 0.2 ? "start" : i > n * 0.8 ? "end" : ""} tabIndex={0} role="img"
            aria-label={`${d.label}: ${formatNumber(d.value)} ${unit}`} style={{ ["--h" as string]: d.value / max }}>
            <span className="bar" />
            {d === peak && d.value > 0 && <span className="bar-val num" aria-hidden="true">{formatNumber(d.value)}</span>}
            <span className="tip" aria-hidden="true">{d.label}: {formatNumber(d.value)} {unit}</span>
          </div>
        ))}
      </div>
      <div className="x-labels" style={{ ["--n" as string]: n }} aria-hidden="true">
        {data.map((d, i) => <span key={d.key}>{i % every === 0 || i === n - 1 ? d.short : ""}</span>)}
      </div>
      <p className="note">Total {formatNumber(total)} {unit}.{total === 0 ? ` ${empty}` : ""}</p>
      <details className="chart-table">
        <summary>Lihat sebagai tabel</summary>
        <table className="rules-table">
          <thead><tr><th scope="col">Waktu</th><th scope="col">{unit[0].toUpperCase() + unit.slice(1)}</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.key}><td>{d.label}</td><td data-label={unit}>{formatNumber(d.value)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

export type ListRow = { key: string; label: string; sub?: string; href?: string; n: number; visitors?: number };
/** Daftar berperingkat untuk data panjang: nomor, nama, jumlah, dan bagian dari total. */
export function StatList({ title, rows, unit, empty, more }: { title: string; rows: ListRow[]; unit: string; empty: string; more?: { href: string; label: string } }) {
  return (
    <section className="stat-block" aria-label={title}>
      <h3>{title}</h3>
      {rows.length === 0 ? <p className="note">{empty}</p> : (
        <ol className="stat-list">
          {rows.map((r, i) => (
            <li key={r.key}>
              <span className="rk num">{i + 1}</span>
              <span className="sl-name">{r.href ? <Link href={r.href}>{r.label}</Link> : r.label}{r.sub && <span className="sl-sub">{r.sub}</span>}</span>
              <span className="sl-val"><b className="num">{formatNumber(r.n)}</b> {unit}{r.visitors !== undefined && <span className="sl-sub">{formatNumber(r.visitors)} pengunjung</span>}</span>
            </li>
          ))}
        </ol>
      )}
      {more && rows.length > 0 && <Link className="text-link" href={more.href}>{more.label}</Link>}
    </section>
  );
}

export const pageLabel = (key: string) => PAGE_LABEL[key] ?? key;
/** Tujuan klik dalam kata-kata: nama halaman internal atau nama situs luar. */
export function targetLabel(t: string) {
  if (!t) return "Tombol, bukan tautan";
  if (/^https?:/.test(t)) { try { return new URL(t).hostname.replace(/^www\./, ""); } catch { return t; } }
  return PAGE_LABEL[t] ?? t;
}

export function AdminHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return <header className="admin-head"><h1>{title}</h1>{children}</header>;
}

export const dayLabel = (iso: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso));
