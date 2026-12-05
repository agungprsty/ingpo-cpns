"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { logoutAction } from "@/app/(user)/home/actions";

type Props = {
  displayName: string;
  targetJenisLabel: string;
  children: React.ReactNode;
};

const onThemeChange = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
};

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function StislaShell({ displayName, targetJenisLabel, children }: Props) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const dark = useSyncExternalStore(onThemeChange, () => document.documentElement.dataset.theme === "dark", () => false);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

  const toggleTheme = () => {
    const root = document.documentElement;
    const next = dark ? "light" : "dark";
    root.classList.add("theme-anim");
    root.dataset.theme = next;
    try { localStorage.setItem("ingpo-theme", next); } catch { /* opsional */ }
    setTimeout(() => root.classList.remove("theme-anim"), 400);
  };

  const closeSidebar = () => setSidebarOpen(false);
  const active = (href: string) => (pathname === href ? " is-active" : "");

  return (
    <div className="st-app">
      <a className="skip" href="#main">Langsung ke konten</a>
      <div className="st-navbar-bg" aria-hidden="true" />

      {sidebarOpen && <div className="st-backdrop" aria-hidden="true" onClick={closeSidebar} />}

      <aside className={`st-sidebar${sidebarOpen ? " is-open" : ""}`} aria-label="Menu ruang belajar">
        <div className="st-brand-row">
          <Link className="st-brand" href="/home" onClick={closeSidebar}>
            antiCPNS
          </Link>
          <button className="btn btn-ghost st-close-btn" type="button" onClick={closeSidebar} aria-label="Tutup menu samping">
            Tutup
          </button>
        </div>

        <nav className="st-nav" aria-label="Navigasi ruang belajar">
          <p className="st-nav-hdr">Dashboard</p>
          <ul>
            <li>
              <Link className={`st-nav-item${active("/home")}`} href="/home" aria-current={pathname === "/home" ? "page" : undefined} onClick={closeSidebar}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" />
                </svg>
                <span>Beranda</span>
              </Link>
            </li>
          </ul>

          <p className="st-nav-hdr">Tryout SKD</p>
          <ul>
            <li>
              <Link className={`st-nav-item${active("/home/tryout")}`} href="/home/tryout" aria-current={pathname === "/home/tryout" ? "page" : undefined} onClick={closeSidebar}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                </svg>
                <span>Paket Tryout</span>
              </Link>
            </li>
            <li>
              <Link className={`st-nav-item${active("/home/riwayat")}`} href="/home/riwayat" aria-current={pathname === "/home/riwayat" ? "page" : undefined} onClick={closeSidebar}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-3 3" />
                </svg>
                <span>Riwayat dan Hasil</span>
              </Link>
            </li>
            <li>
              <Link className={`st-nav-item${active("/home/kisi-kisi")}`} href="/home/kisi-kisi" aria-current={pathname === "/home/kisi-kisi" ? "page" : undefined} onClick={closeSidebar}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                </svg>
                <span>Kisi-kisi dan Kalkulator</span>
              </Link>
            </li>
          </ul>

          <p className="st-nav-hdr">Akun</p>
          <ul>
            <li>
              <Link className={`st-nav-item${active("/home/pengaturan")}`} href="/home/pengaturan" aria-current={pathname === "/home/pengaturan" ? "page" : undefined} onClick={closeSidebar}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" /><path d="M20 21a8 8 0 0 0-16 0" />
                </svg>
                <span>Profil dan Keamanan</span>
              </Link>
            </li>
          </ul>
        </nav>

        <div className="st-side-cta">
          <Link className="btn btn-primary st-side-btn" href="/" onClick={closeSidebar}>
            Situs Publik antiCPNS
          </Link>
        </div>
      </aside>

      <div className="st-body">
        <header className="st-topbar">
          <div className="st-topbar-left">
            <button
              type="button"
              className="btn st-burger"
              aria-label="Buka menu navigasi"
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen((v) => !v)}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M3 6h18M3 12h18M3 18h18" />
              </svg>
            </button>
            <div className="st-top-meta">
              <span className="st-top-greet">Ruang Belajar</span>
              <span className="st-top-pill">Formasi {targetJenisLabel}</span>
            </div>
          </div>

          <div className="st-topbar-right">
            <button
              type="button"
              className="btn st-top-btn"
              onClick={toggleTheme}
              aria-pressed={dark}
              aria-label={dark ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
            >
              {dark ? "Terang" : "Gelap"}
            </button>
            <Link className="st-user-chip" href="/home/pengaturan" aria-label={`Profil ${displayName}`}>
              <span className="st-avatar" aria-hidden="true">{initialsOf(displayName)}</span>
              <span className="st-user-name">{displayName}</span>
            </Link>
            <form action={logoutAction}>
              <button type="submit" className="btn st-top-btn">
                Keluar
              </button>
            </form>
          </div>
        </header>

        <main id="main" className="st-main">
          {children}
        </main>

        <footer className="st-footer">
          <p>© 2026 antiCPNS. Bukan situs resmi BKN atau KemenPANRB.</p>
          <nav aria-label="Tautan bawah ruang belajar">
            <Link href="/privasi">Privasi</Link>
            <Link href="/">Situs publik</Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
