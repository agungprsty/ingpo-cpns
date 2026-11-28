import { connection } from "next/server";
import { Suspense } from "react";
import { AdminNav, MenuList } from "@/components/admin-nav";
import { unreadCount } from "@/lib/admin-data";
import { isAdmin } from "@/lib/auth";

// Kerangka halaman admin yang sudah masuk: menu + isi. Tiap halaman tetap memanggil requireAdmin().
export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="admin-shell">
      <Suspense fallback={<MenuList unread={0} />}><Nav /></Suspense>
      <div className="admin-main">{children}</div>
    </div>
  );
}

async function Nav() {
  await connection();
  return <AdminNav unread={(await isAdmin()) ? await unreadCount() : 0} />;
}
