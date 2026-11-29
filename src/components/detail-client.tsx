"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { formatUsia } from "@/lib/format";
import { formasiUrl, LAST_QUERY_KEY, type Query } from "@/lib/url";
import { Combobox, type Option } from "./combobox";

const noSubscribe = () => () => {};
/** Pencarian terakhir dari sessionStorage (server: kosong; klien menyusul setelah hidrasi). */
function useLastQuery(): string {
  return useSyncExternalStore(noSubscribe, () => { try { return sessionStorage.getItem(LAST_QUERY_KEY) ?? "{}"; } catch { return "{}"; } }, () => "{}");
}
const parse = (s: string): Query => { try { return JSON.parse(s); } catch { return {}; } };

export function BackToResults() {
  const last = useLastQuery();
  return <Link className="btn btn-secondary" href={formasiUrl(parse(last))}>Kembali ke hasil</Link>;
}

type FitProps = { pendidikan: string[]; usiaMin: number | null; usiaMax: number | null; jenis: string; options: Option[] };

export function FitCheck(props: FitProps) {
  const last = useLastQuery();
  // key: isian awal diisi ulang dari pencarian terakhir setelah hidrasi
  return <FitCheckInner key={last} initial={parse(last)} {...props} />;
}

function Verdict({ kind, mark, title, sub }: { kind: "ok" | "no" | ""; mark: string; title: string; sub: string }) {
  return <div className={`verdict ${kind}`}><span className="mark" aria-hidden="true">{mark}</span><p><b>{title}</b><span>{sub}</span></p></div>;
}

function FitCheckInner({ initial, pendidikan, usiaMin, usiaMax, jenis, options }: FitProps & { initial: Query }) {
  const [umur, setUmur] = useState(String(initial.umur ?? ""));
  const [jurusan, setJurusan] = useState(String(initial.pendidikan ?? ""));
  const usia = formatUsia(usiaMin, usiaMax);
  const u = Number(umur), p = jurusan.trim().toUpperCase();
  const umurOk = (usiaMin == null || u >= usiaMin) && (usiaMax == null || u <= usiaMax);
  const jurusanOk = !!p && pendidikan.includes(p);
  const bothFilled = !!u && !!p;
  const allOk = bothFilled && umurOk && jurusanOk;
  return (
    <div className="check">
      <h2 id="check-title">Cek kecocokan</h2>
      <p>Isi umur dan jurusanmu untuk melihat apakah memenuhi syarat dasar formasi ini.</p>
      <div className="check-form">
        <div>
          <label className="lbl" htmlFor="c-umur">Umur</label>
          <input
            className="input"
            id="c-umur"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={2}
            autoComplete="off"
            placeholder="Misalnya 25"
            value={umur}
            onChange={(e) => setUmur(e.target.value.replace(/\D/g, ""))}
          />
        </div>
        <Combobox id="f-check" name="cek-jurusan" label="Jurusan di ijazah" placeholder="Ketik jurusanmu" options={options} defaultValue={jurusan}
          empty="Tidak ada jurusan yang cocok. Periksa ejaan sesuai ijazah." clearLabel="Hapus jurusan" onChange={(v) => setJurusan(v)} />
      </div>
      <div className="verdicts" aria-live="polite">
        {bothFilled && (
          <p className={`fit-summary ${allOk ? "ok" : "no"}`}>
            {allOk ? "Memenuhi syarat dasar umur dan jurusan" : "Belum memenuhi syarat dasar formasi ini"}
          </p>
        )}
        {!u && <Verdict kind="" mark="?" title="Umur belum diisi" sub={usia ? `Batas usia formasi ini ${usia}.` : "Batas usia tidak dicantumkan."} />}
        {!!u && umurOk && <Verdict kind="ok" mark="✓" title={`Umur ${u} tahun memenuhi`} sub={usia ? `Batas usia ${usia}.` : "Batas usia tidak dicantumkan."} />}
        {!!u && !umurOk && <Verdict kind="no" mark="✕" title={`Umur ${u} tahun tidak memenuhi`} sub={`Batas usia ${usia}.`} />}
        {!p && <Verdict kind="" mark="?" title="Jurusan belum diisi" sub="Pilih jurusan sesuai ijazah." />}
        {jurusanOk && <Verdict kind="ok" mark="✓" title="Jurusanmu tercantum" sub={p} />}
        {!!p && !jurusanOk && <Verdict kind="no" mark="✕" title="Jurusanmu tidak tercantum" sub="Nama jurusan harus sama persis dengan daftar di formasi ini." />}
        {jenis === "LULUSAN TERBAIK" && <Verdict kind="" mark="!" title="Khusus lulusan cumlaude" sub="Wajib predikat cumlaude serta akreditasi A/Unggul untuk perguruan tinggi dan prodi saat lulus." />}
        {jenis === "PUTRA/PUTRI PAPUA" && <Verdict kind="" mark="!" title="Khusus putra/putri Papua" sub="Wajib surat keterangan asli Papua dari Kepala Desa atau Kepala Suku." />}
        {jenis === "PENYANDANG DISABILITAS" && <Verdict kind="" mark="!" title="Khusus penyandang disabilitas" sub="Ikuti ketentuan dokumen disabilitas di pengumuman instansi." />}
      </div>
    </div>
  );
}
