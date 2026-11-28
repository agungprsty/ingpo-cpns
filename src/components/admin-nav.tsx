"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { logoutAction } from "@/app/admin/actions";
import { ADMIN_MENU } from "@/lib/admin-menu";

/** Menu admin: samping di desktop, baris geser di ponsel. `unread` = pesan belum ditangani. */
export function AdminNav({ unread }: { unread: number }) {
  const path = usePathname();
  useEffect(() => {
    // ponsel: menu berupa baris geser, pastikan halaman aktif terlihat
    document.querySelector(".admin-menu a[aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [path]);
  return <MenuList unread={unread} current={(href) => (href === "/admin" ? path === href : path.startsWith(href))} />;
}

/** Versi tanpa penanda halaman aktif, untuk kerangka sebelum data siap. */
export function MenuList({ unread, current = () => false }: { unread: number; current?: (href: string) => boolean }) {
  return (
    <nav className="admin-menu" aria-label="Menu admin">
      <ul>
        {ADMIN_MENU.map((m) => (
          <li key={m.href}>
            <Link href={m.href} aria-current={current(m.href) ? "page" : undefined}>
              {m.label}
              {m.href === "/admin/pesan" && unread > 0 && <span className="menu-badge" aria-label={`${unread} belum ditangani`}>{unread}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <form action={logoutAction} className="menu-logout"><button className="btn btn-secondary" type="submit">Keluar</button></form>
    </nav>
  );
}
