"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Muncul-saat-digulir + angka menghitung naik. Hanya elemen yang berada DI BAWAH layar saat
// halaman dimuat yang disembunyikan (.pending), jadi konten tidak pernah hilang bila JS lambat,
// gagal, atau konten datang belakangan lewat streaming. Mati jika pengguna memilih kurangi gerak.
export function Motion() {
  const path = usePathname();
  useEffect(() => {
    if (!document.documentElement.classList.contains("motion") || !("IntersectionObserver" in window)) return;
    const fmt = new Intl.NumberFormat("id-ID");
    const countUp = (el: HTMLElement) => {
      if (el.dataset.counted) return;
      const target = Number(el.dataset.count);
      if (!target) return;
      el.dataset.counted = "1";
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / 1100);
        el.textContent = fmt.format(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        en.target.classList.add("in");
        en.target.querySelectorAll<HTMLElement>("[data-count]").forEach(countUp);
        if (en.target instanceof HTMLElement && en.target.dataset.count) countUp(en.target);
        io.unobserve(en.target);
      }
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    const scan = () => {
      document.querySelectorAll<HTMLElement>(".reveal:not([data-rv]), .road:not([data-rv])").forEach((el) => {
        el.dataset.rv = "";
        if (el.getBoundingClientRect().top > innerHeight) {
          el.classList.add("pending");
          io.observe(el);
        } else {
          el.querySelectorAll<HTMLElement>("[data-count]").forEach(countUp);
          if (el.dataset.count) countUp(el);
        }
      });
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect(); mo.disconnect();
      document.querySelectorAll(".pending:not(.in)").forEach((el) => el.classList.add("in")); // jangan ada yang tertinggal tersembunyi
    };
  }, [path]);
  return null;
}
