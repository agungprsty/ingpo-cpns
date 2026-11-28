"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

// Analitik pihak pertama: tanpa cookie, tanpa pihak ketiga. Isi kolom formulir tidak pernah dibaca.
const optedOut = () => navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

function send(data: Record<string, string>) {
  if (optedOut()) return;
  const body = JSON.stringify(data);
  if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" })))
    fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
}
const here = () => location.pathname + location.search;

export function Analytics() {
  const pathname = usePathname();
  const qs = useSearchParams().toString();
  const first = useRef(true);
  useEffect(() => {
    // perujuk hanya relevan untuk halaman pertama; navigasi berikutnya terjadi di dalam situs
    send({ type: "view", path: pathname + (qs ? `?${qs}` : ""), ref: first.current ? document.referrer || "direct" : "" });
    first.current = false;
  }, [pathname, qs]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("a, button");
      if (!el || el.closest("[data-no-track]")) return;
      // kartu (mis. baris formasi) diwakili judulnya; selain itu teks yang terlihat, bukan textContent yang menempelkan kata
      const label = (el.getAttribute("aria-label") || el.querySelector("h1, h2, h3, h4")?.textContent || (el as HTMLElement).innerText || "").trim();
      const href = el instanceof HTMLAnchorElement ? el.getAttribute("href") ?? "" : "";
      send({ type: "click", path: here(), label, target: href });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
