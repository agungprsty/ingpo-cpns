"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { jenisLabel } from "@/lib/cpns";
import { formasiUrl, LAST_QUERY_KEY, type Query } from "@/lib/url";
import { Combobox, type Option } from "./combobox";

const PEND_EMPTY = "Tidak ada jurusan yang cocok. Periksa ejaan sesuai ijazah, misalnya S-1 TEKNIK INFORMATIKA.";

/** Kotak cari di beranda: jurusan saja, lalu buka halaman hasil (umur ada di filter halaman hasil). */
export function HomeSearch({ pendidikan }: { pendidikan: Option[] }) {
  const router = useRouter();
  return (
    <form
      className="search reveal"
      role="search"
      aria-label="Cari formasi CPNS"
      style={{ ["--i" as string]: 3 }}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        router.push(formasiUrl({ pendidikan: String(f.get("pendidikan") ?? "").trim() }));
      }}
    >
      <Combobox id="f-pend" name="pendidikan" label="Jurusan di ijazah" hideLabel placeholder="Ketik jurusanmu di sini" options={pendidikan} empty={PEND_EMPTY} clearLabel="Hapus jurusan" />
      <div className="actions">
        <button className="btn btn-primary" type="submit">Cari formasi</button>
        <Link className="btn btn-secondary" href="/formasi">Semua formasi</Link>
      </div>
    </form>
  );
}

const DESKTOP = "(min-width: 1024px)";
const onMedia = (cb: () => void) => { const m = matchMedia(DESKTOP); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };

type FilterProps = { q: Query; pendidikan: Option[]; instansi: Option[]; jenis: { value: string; formasi: number }[]; total: number };

/** Panel filter halaman /formasi. Hasil dirender server dari URL; panel ini hanya mengubah URL. */
export function FormasiFilters({ q, pendidikan, instansi, jenis, total }: FilterProps) {
  const router = useRouter();
  const active = (["pendidikan", "umur", "instansi", "jenis"] as const).filter((k) => q[k]).length;
  const [open, setOpen] = useState(false);
  // Di desktop panel selalu terbuka (juga untuk pembaca layar, bukan hanya tampak lewat CSS).
  const desktop = useSyncExternalStore(onMedia, () => matchMedia(DESKTOP).matches, () => false);
  const scrollAfterNav = useRef(false);
  useEffect(() => {
    // Gulir ke hasil SETELAH hasil baru dirender (bukan sebelum), agar tidak bergeser.
    if (scrollAfterNav.current) { scrollAfterNav.current = false; document.getElementById("hasil-title")?.scrollIntoView(); }
    const { urut: _u, n: _n, ...rest } = q; // eslint-disable-line @typescript-eslint/no-unused-vars
    try { sessionStorage.setItem(LAST_QUERY_KEY, JSON.stringify(rest)); } catch { /* opsional */ }
  }, [q]);
  const go = (form: HTMLFormElement, collapse: boolean) => {
    const f = new FormData(form);
    const val = (k: string) => String(f.get(k) ?? "").trim();
    router.push(formasiUrl({ pendidikan: val("pendidikan"), umur: val("umur"), instansi: val("instansi"), jenis: val("jenis"), urut: q.urut }), { scroll: false });
    if (collapse && matchMedia("(max-width: 1023px)").matches) {
      setOpen(false);
      scrollAfterNav.current = true;
      document.getElementById("hasil-title")?.scrollIntoView();
    }
  };
  return (
    <details className="filter-wrap" open={open || desktop} onToggle={(e) => { if (!desktop) setOpen(e.currentTarget.open); }}>
      <summary className="filter-sum"><span className="sum-label">Filter jurusan, umur, instansi{active > 0 && <span className="count">{active} aktif</span>}</span></summary>
      {/* key: form dibuat ulang saat URL berubah (mis. chip filter dihapus) agar isian ikut sinkron */}
      <form key={JSON.stringify(q)} className="filter-panel" role="search" aria-label="Filter formasi" noValidate onSubmit={(e) => { e.preventDefault(); go(e.currentTarget, true); }}>
        <Combobox id="f-pend" name="pendidikan" label="Jurusan di ijazah" placeholder="Ketik, misalnya hukum" options={pendidikan} empty={PEND_EMPTY} clearLabel="Hapus jurusan" defaultValue={String(q.pendidikan ?? "")}
          onChange={(_, typing) => { if (!typing) { const form = document.querySelector<HTMLFormElement>(".filter-panel"); if (form) setTimeout(() => go(form, false)); } }} />
        <div>
          <label className="lbl" htmlFor="f-umur">Umur</label>
          <input className="input" id="f-umur" name="umur" type="number" inputMode="numeric" min={15} max={70} placeholder="Misalnya 25" defaultValue={String(q.umur ?? "")} />
        </div>
        <Combobox id="f-ins" name="instansi" label="Instansi" placeholder="Semua instansi" options={instansi} empty="Instansi ini belum membuka formasi CPNS di SSCASN." clearLabel="Hapus instansi" strict defaultValue={String(q.instansi ?? "")}
          onChange={() => { const form = document.querySelector<HTMLFormElement>(".filter-panel"); if (form) setTimeout(() => go(form, false)); }} />
        {desktop ? (
          <fieldset>
            <legend className="lbl">Jenis formasi</legend>
            <div className="seg" onChange={(e) => go((e.target as HTMLInputElement).form!, false)}>
              <label><input type="radio" name="jenis" value="" defaultChecked={!q.jenis} /><span>Semua</span><small>{total.toLocaleString("id-ID")}</small></label>
              {jenis.map((j) => (
                <label key={j.value}><input type="radio" name="jenis" value={j.value} defaultChecked={q.jenis === j.value} /><span>{jenisLabel(j.value)}</span><small>{j.formasi.toLocaleString("id-ID")}</small></label>
              ))}
            </div>
          </fieldset>
        ) : (
          <div>
            <label className="lbl" htmlFor="f-jenis">Jenis formasi</label>
            <select className="input" id="f-jenis" name="jenis" defaultValue={String(q.jenis ?? "")} onChange={(e) => go(e.currentTarget.form!, false)}>
              <option value="">Semua ({total.toLocaleString("id-ID")})</option>
              {jenis.map((j) => (
                <option key={j.value} value={j.value}>{jenisLabel(j.value)} ({j.formasi.toLocaleString("id-ID")})</option>
              ))}
            </select>
          </div>
        )}
        <div className="actions">
          <button className="btn btn-primary" type="submit">Terapkan</button>
          <button className="btn btn-secondary" type="button" onClick={() => router.push("/formasi", { scroll: false })}>Reset</button>
        </div>
      </form>
    </details>
  );
}

export function SortSelect({ q }: { q: Query }) {
  const router = useRouter();
  return (
    <div className="sort">
      <label className="lbl" htmlFor="f-urut">Urutkan</label>
      <select className="input" id="f-urut" defaultValue={String(q.urut ?? "kursi")} onChange={(e) => router.push(formasiUrl({ ...q, n: undefined, urut: e.target.value === "kursi" ? undefined : e.target.value }), { scroll: false })}>
        <option value="kursi">Kursi terbanyak</option>
        <option value="gaji">Gaji tertinggi</option>
        <option value="nama">Nama A–Z</option>
      </select>
    </div>
  );
}

export function InstansiSortSelect({ urut, q }: { urut: string; q: string }) {
  const router = useRouter();
  return (
    <div className="ins-sort">
      <label className="lbl" htmlFor="ins-urut">Urutkan</label>
      <select
        className="input"
        id="ins-urut"
        key={`${urut}|${q}`}
        defaultValue={urut}
        onChange={(e) => {
          const sp = new URLSearchParams();
          if (e.target.value !== "kursi") sp.set("urut", e.target.value);
          if (q) sp.set("q", q);
          const qs = sp.toString();
          router.push(qs ? `/instansi?${qs}` : "/instansi", { scroll: false });
        }}
      >
        <option value="kursi">Kursi terbanyak</option>
        <option value="ketat">Persaingan terketat</option>
        <option value="sedang">Persaingan sedang</option>
        <option value="longgar">Persaingan terlonggar</option>
        <option value="pelamar">Pelamar terbanyak</option>
        <option value="submit">Submit terbanyak</option>
      </select>
    </div>
  );
}
