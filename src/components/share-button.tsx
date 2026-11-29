"use client";

import { useState } from "react";

type ShareButtonProps = {
  title: string;
  text: string;
  url?: string;
  label?: string;
};

// Tombol bagikan tautan: pakai Web Share API bila tersedia, fallback salin ke clipboard.
export function ShareButton({ title, text, url, label = "Bagikan halaman ini" }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const targetUrl = url || window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: targetUrl });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Abaikan bila akses clipboard diblokir browser.
    }
  }

  return (
    <button type="button" className="btn btn-secondary share-btn" onClick={handleShare}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" />
      </svg>
      <span>{copied ? "Tautan disalin" : label}</span>
    </button>
  );
}
