import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminHead } from "@/components/admin-ui";
import { getSubscribers } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Subscribers" };

const short = (d: Date) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(d);

export default function Page() {
  return <Suspense fallback={<AdminHead title="Subscribers" />}><Content /></Suspense>;
}

async function Content() {
  await connection();
  await requireAdmin();
  const { items, total } = await getSubscribers();
  return (
    <>
      <AdminHead title="Subscribers"><p className="lede-sm">{formatNumber(total)} email dari formulir langganan di halaman Kontak, terbaru di atas.</p></AdminHead>
      {items.length ? (
        <div className="table-scroll" style={{ marginTop: 16 }}>
          <table className="rules-table">
            <thead><tr><th scope="col">Email</th><th scope="col">Jurusan</th><th scope="col">Daftar</th></tr></thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id}><td>{s.email}</td><td data-label="Jurusan">{s.jurusan ?? "-"}</td><td data-label="Daftar">{short(s.createdAt)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="note" style={{ marginTop: 16 }}>Belum ada subscriber.</p>}
    </>
  );
}
