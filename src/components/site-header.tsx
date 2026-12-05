"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useRef, useSyncExternalStore, type ReactNode, type RefObject } from "react";

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/formasi", label: "Formasi" },
  { href: "/instansi", label: "Instansi" },
  { href: "/jadwal", label: "Jadwal" },
  { href: "/skd", label: "SKD" },
  { href: "/funfact", label: "Fun fact" },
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

const MOBILE_TABS = [
  {
    href: "/",
    label: "Beranda",
    icon: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z" />,
  },
  {
    href: "/formasi",
    label: "Formasi",
    icon: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  },
  {
    href: "/instansi",
    label: "Instansi",
    icon: <><path d="M3 21h18" /><path d="M5 21V7l7-4 7 4v14" /><path d="M9 21v-5h6v5" /></>,
  },
  {
    href: "/jadwal",
    label: "Jadwal",
    icon: <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>,
  },
  {
    href: "/skd",
    label: "SKD",
    icon: <><path d="M4 19h16" /><path d="M7 15v-4M12 15V7M17 15v-6" /></>,
  },
];

function MobileTabLinks({ path }: { path?: string }) {
  const current = (href: string) => {
    if (!path) return undefined;
    if (path === href) return "page" as const;
    return href !== "/" && path.startsWith(`${href}/`) ? ("true" as const) : undefined;
  };
  return (
    <>
      {MOBILE_TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={current(t.href)}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {t.icon}
          </svg>
          <span>{t.label}</span>
        </Link>
      ))}
    </>
  );
}
function PathMobileTabs() {
  return <MobileTabLinks path={usePathname()} />;
}
const MobileBottomNav = () => (
  <nav className="mob-nav" aria-label="Navigasi cepat">
    <Suspense fallback={<MobileTabLinks />}><PathMobileTabs /></Suspense>
  </nav>
);

function FabInner() {
  const path = usePathname();
  if (!path || path === "/bantu-pilih" || path.startsWith("/bantu-pilih/") || path === "/masuk" || path === "/daftar" || path === "/akun" || path.startsWith("/akun/")) return null;
  return (
    <Link className="bp-fab" href="/bantu-pilih" aria-label="Bantu Pilih formasi CPNS">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        <path d="M9.7 9.5a2.4 2.4 0 0 1 4.6.8c0 1.5-2.3 2-2.3 2.7" />
        <path d="M12 16.5h.01" />
      </svg>
      <span>Bantu Pilih</span>
    </Link>
  );
}
const BantuPilihFab = () => <Suspense fallback={null}><FabInner /></Suspense>;

export function SiteHeader({ authSlot, mobileAuthSlot }: { authSlot?: ReactNode; mobileAuthSlot?: ReactNode }) {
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
          <Link className="brand" href="/">antiCPNS</Link>
          <nav className="nav-links" aria-label="Utama"><NavLinks menu={menu} /></nav>
          <div className="nav-actions">
            {authSlot ?? <Link className="btn btn-secondary nav-akun" href="/masuk">Masuk</Link>}
            <button className="btn btn-ghost theme-head" type="button" onClick={toggleTheme} aria-pressed={dark} aria-label={dark ? "Ganti ke tema terang" : "Ganti ke tema gelap"}>
              {dark ? "Terang" : "Gelap"}
            </button>
            <button className="btn btn-ghost menu-btn" type="button" ref={menuBtn} aria-haspopup="dialog" aria-controls="menu" onClick={() => menu.current?.showModal()}>Menu</button>
          </div>
        </div>
      </header>
      <dialog className="menu" id="menu" aria-label="Menu" ref={menu} onClose={() => menuBtn.current?.focus()} onClick={(e) => { if (e.target === menu.current) menu.current?.close(); }}>
        <div className="menu-head">
          <span className="brand">antiCPNS</span>
          <button className="btn btn-ghost" type="button" onClick={() => menu.current?.close()}>Tutup</button>
        </div>
        <NavLinks menu={menu} inMenu />
        {/* Di ponsel tombol akun & tema ada di sini agar header tetap lega */}
        <div className="menu-theme" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) menu.current?.close(); }}>
          {mobileAuthSlot ?? <Link className="btn btn-primary" href="/masuk">Masuk atau daftar</Link>}
          <button className="btn btn-secondary" type="button" onClick={toggleTheme} aria-pressed={dark}>
            {dark ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
          </button>
        </div>
      </dialog>
      <MobileBottomNav />
      <BantuPilihFab />
    </>
  );
}
