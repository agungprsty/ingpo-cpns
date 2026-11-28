import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminHead } from "@/components/admin-ui";
import { getInbox, type Inbox as InboxRows } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { topikLabel } from "@/lib/contact";
import { toggleMessageAction } from "../../actions";

export const metadata: Metadata = { title: "Pesan" };

const short = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(d) : "-";

export default function Page({ searchParams }: PageProps<"/admin/pesan">) {
  return <Suspense fallback={<AdminHead title="Pesan masuk" />}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: Pick<PageProps<"/admin/pesan">, "searchParams">) {
  await connection();
  await requireAdmin();
  const status = (await searchParams).status === "selesai" ? "selesai" : "baru";
  const { items, unread } = await getInbox(status);
  return (
    <>
      <AdminHead title="Pesan masuk"><p className="lede-sm">Dari formulir kontak. Balas lewat email, lalu tandai selesai agar pindah ke daftar Selesai.</p></AdminHead>
      <nav className="range-tabs" aria-label="Status pesan">
        <Link href="/admin/pesan" aria-current={status === "baru" ? "page" : undefined}>Belum ditangani {unread}</Link>
        <Link href="/admin/pesan?status=selesai" aria-current={status === "selesai" ? "page" : undefined}>Selesai</Link>
      </nav>
      {items.length ? <Inbox items={items} /> : <p className="note" style={{ marginTop: 16 }}>{status === "baru" ? "Tidak ada pesan yang menunggu. Semua sudah ditangani." : "Belum ada pesan yang ditandai selesai."}</p>}
    </>
  );
}

function Inbox({ items }: { items: InboxRows }) {
  return (
    <ul className="inbox">
      {items.map((m) => {
        const subject = `Balasan antiCPNS: ${topikLabel(m.topik)}`;
        const body = `\n\n\nPesanmu ${short(m.createdAt)}:\n${m.pesan.slice(0, 1000)}`;
        return (
          <li key={m.id} className={m.handledAt ? "done" : ""}>
            <div className="inbox-meta">
              {m.handledAt ? <span className="muted">Selesai</span> : <span className="new-tag">Baru</span>}
              <b>{topikLabel(m.topik)}</b>
              <span>{m.nama ?? "Tanpa nama"}, {m.email}</span>
              <span className="muted">{short(m.createdAt)}</span>
            </div>
            {m.formasi && <p className="inbox-ref">Formasi: {m.formasi}</p>}
            <p className="inbox-body">{m.pesan}</p>
            <div className="inbox-actions">
              <a className="btn btn-secondary" href={`mailto:${m.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}>Balas lewat email</a>
              <form action={toggleMessageAction}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="done" value={m.handledAt ? "0" : "1"} />
                <button className="btn btn-secondary" type="submit">{m.handledAt ? "Tandai belum ditangani" : "Tandai selesai"}</button>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

