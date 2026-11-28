"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useRef, useSyncExternalStore, type RefObject } from "react";

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/formasi", label: "Cari formasi" },
  { href: "/instansi", label: "Instansi" },
  { href: "/jadwal", label: "Jadwal" },
  { href: "/skd", label: "SKD" },
  { href: "/tentang", label: "Tentang" },
  { href: "/kontak", label: "Kontak" },
];

const onThemeChange = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
};
const onScroll = (cb: () => void) => { addEventListener("scroll", cb, { passive: true }); return () => removeEventListener("scroll", cb); };

type LinkProps = { inMenu?: boolean; menu: RefObject<HTMLDialogElement | null> };
function Links({ path, inMenu, menu }: LinkProps & { path?: string }) {
  const current = (href: string) => {
    if (!path) return undefined;
    if (path === href) return "page" as const;
    return path.startsWith(`${href}/`) ? ("true" as const) : undefined;
  };
  const els = NAV.map((n) => <Link key={n.href} href={n.href} aria-current={current(n.href)} onClick={() => menu.current?.close()}>{n.label}</Link>);
  return inMenu ? <ul>{els.map((l) => <li key={l.key}>{l}</li>)}</ul> : <>{els}</>;
}
function PathLinks(props: LinkProps) {
  return <Links path={usePathname()} {...props} />;
}
// usePathname suspend di rute dinamis yang tidak di-prerender; fallback = link yang sama tanpa penanda aktif.
const NavLinks = (props: LinkProps) => <Suspense fallback={<Links {...props} />}><PathLinks {...props} /></Suspense>;

export function SiteHeader() {
  const menu = useRef<HTMLDialogElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const dark = useSyncExternalStore(onThemeChange, () => document.documentElement.dataset.theme === "dark", () => false);
  const scrolled = useSyncExternalStore(onScroll, () => scrollY > 8, () => false);
  const toggleTheme = () => {
    const root = document.documentElement;
    const next = dark ? "light" : "dark";
    root.classList.add("theme-anim");
    root.dataset.theme = next;
    try { localStorage.setItem("ingpo-theme", next); } catch { /* penyimpanan opsional */ }
    setTimeout(() => root.classList.remove("theme-anim"), 400);
  };

  return (
    <>
      <header className={`nav${scrolled ? " scrolled" : ""}`}>
        <div className="wrap">
          <Link className="brand" href="/">ingpo-cpns</Link>
          <nav className="nav-links" aria-label="Utama"><NavLinks menu={menu} /></nav>
          <button className="btn btn-ghost theme-head" type="button" onClick={toggleTheme} aria-pressed={dark} aria-label={dark ? "Ganti ke tema terang" : "Ganti ke tema gelap"}>
            {dark ? "Terang" : "Gelap"}
          </button>
          <button className="btn btn-ghost menu-btn" type="button" ref={menuBtn} aria-haspopup="dialog" aria-controls="menu" onClick={() => menu.current?.showModal()}>Menu</button>
        </div>
      </header>
      <dialog className="menu" id="menu" aria-label="Menu" ref={menu} onClose={() => menuBtn.current?.focus()} onClick={(e) => { if (e.target === menu.current) menu.current?.close(); }}>
        <div className="menu-head">
          <span className="brand">ingpo-cpns</span>
          <button className="btn btn-ghost" type="button" onClick={() => menu.current?.close()}>Tutup</button>
        </div>
        <NavLinks menu={menu} inMenu />
        {/* Di ponsel tombol tema ada di sini, bukan di header */}
        <div className="menu-theme">
          <button className="btn btn-secondary" type="button" onClick={toggleTheme} aria-pressed={dark}>
            {dark ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
          </button>
        </div>
      </dialog>
    </>
  );
}
