"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const AFFILIATE_URL = "https://s.shopee.co.id/9078dTCgYF?share_channel_code=2";
const STORAGE_KEY_DATE = "cpns_ad_shown_date";
const DELAY_MS = 5000;
const QUIET_PREFIXES = ["/masuk", "/daftar", "/akun", "/tryout/kerjakan"];

function todayKey(): string {
  return new Date().toLocaleDateString("en-CA");
}

// Popup afiliasi Shopee: tampil sekali sehari setelah user berada di halaman > 5 detik.
// Tidak tampil di halaman autentikasi, ruang belajar akun, atau pengerjaan ujian.
export function AffiliatePopup() {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const suppressed = Boolean(pathname && QUIET_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`)));

  useEffect(() => {
    if (suppressed) return;
    try {
      const today = todayKey();
      if (localStorage.getItem(STORAGE_KEY_DATE) === today) return;

      const timer = window.setTimeout(() => {
        try {
          if (localStorage.getItem(STORAGE_KEY_DATE) === today) return;
          localStorage.setItem(STORAGE_KEY_DATE, today);
          const dialog = dialogRef.current;
          if (dialog && !dialog.open) dialog.showModal();
        } catch {
          // Abaikan jika penyimpanan browser diblokir.
        }
      }, DELAY_MS);

      return () => window.clearTimeout(timer);
    } catch {
      // Abaikan jika penyimpanan browser diblokir.
    }
  }, [suppressed]);

  if (suppressed) return null;

  function handleCloseAndRedirect() {
    dialogRef.current?.close();
    window.open(AFFILIATE_URL, "_blank", "noopener,noreferrer");
  }

  return (
    <dialog
      ref={dialogRef}
      className="ad-dialog"
      aria-labelledby="ad-dialog-title"
      data-no-track
    >
      <div className="ad-head">
        <span className="ad-tag">Rekomendasi</span>
        <button
          type="button"
          className="btn btn-ghost ad-close"
          onClick={handleCloseAndRedirect}
          aria-label="Tutup"
        >
          Tutup
        </button>
      </div>

      <div className="ad-body">
        <Image
          src="/6079898276669886991.jpg"
          alt="Buku Paten Kisi-Kisi Tes CPNS CAT Tahun 2027"
          width={240}
          height={240}
          sizes="240px"
          className="ad-img"
        />
        <h2 id="ad-dialog-title" className="ad-title">
          Buku Paten Kisi-Kisi Tes CPNS CAT Tahun 2027
        </h2>
        <p className="ad-desc">
          Promo Buku Paten Kisi-Kisi Tes CPNS CAT Tahun 2027 dengan harga{" "}
          <strong className="num">Rp130.000</strong>.
        </p>
        <a
          href={AFFILIATE_URL}
          target="_blank"
          rel="sponsored noopener noreferrer"
          className="btn btn-primary ad-cta"
          onClick={() => dialogRef.current?.close()}
        >
          Dapatkan di Shopee sekarang!
        </a>
      </div>
    </dialog>
  );
}
