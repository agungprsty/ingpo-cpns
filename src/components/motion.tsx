"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Muncul-saat-digulir + angka menghitung naik.
// Pakai WeakSet (tanpa menulis atribut data-rv/data-counted ke DOM) dan tunda scan sesudah hidrasi
// agar tidak pernah bentrok dengan streaming <Suspense> React 19.
export function Motion() {
  const path = usePathname();
  useEffect(() => {
    if (!document.documentElement.classList.contains("motion") || !("IntersectionObserver" in window)) return;
    const fmt = new Intl.NumberFormat("id-ID");
    const seen = new WeakSet<Element>();
    const counted = new WeakSet<Element>();

    const countUp = (el: HTMLElement) => {
      if (counted.has(el)) return;
      const target = Number(el.dataset.count);
      if (!target) return;
      counted.add(el);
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
      document.querySelectorAll<HTMLElement>(".reveal, .road").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        if (el.getBoundingClientRect().top > innerHeight) {
          el.classList.add("pending");
          io.observe(el);
        }
      });
    };

    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(scan, 180);
    };

    schedule();
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.clearTimeout(timer);
      io.disconnect();
      mo.disconnect();
      document.querySelectorAll(".pending:not(.in)").forEach((el) => el.classList.add("in"));
    };
  }, [path]);
  return null;
}
