"use client";

import { useState } from "react";

type ShareButtonProps = {
  title: string;
  text: string;
  /** Path relatif (mis. "/funfact") atau URL penuh. Kosongkan untuk memakai URL halaman saat ini. */
  url?: string;
  label?: string;
};

function resolveShareUrl(raw?: string): string {
  if (!raw) return window.location.href;
  try {
    const resolved = new URL(raw, window.location.origin);
    // Jika domain sama dengan origin aktif (mis. https://anticpns.web.id), pakai origin aktif agar tidak jatuh ke http.
    if (resolved.hostname === window.location.hostname) {
      return `${window.location.origin}${resolved.pathname}${resolved.search}${resolved.hash}`;
    }
    return resolved.toString();
  } catch {
    return window.location.href;
  }
}

async function copyText(payload: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(payload);
      return true;
    } catch { /* fallback textarea di bawah */ }
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = payload;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

// Tombol bagikan tautan: pakai Web Share API di ponsel, fallback salin teks + URL ke clipboard.
export function ShareButton({ title, text, url, label = "Bagikan halaman ini" }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const targetUrl = resolveShareUrl(url);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text, url: targetUrl });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }

    const ok = await copyText(`${text}\n${targetUrl}`);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  }

  return (
    <button type="button" className="btn btn-secondary share-btn" onClick={handleShare} aria-live="polite">
      {copied ? (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" />
        </svg>
      )}
      <span>{copied ? "Tautan disalin" : label}</span>
    </button>
  );
}
