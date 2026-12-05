"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { evaluateSkd, jenisLabel, ruleText, SKD_JENIS_ORDER, SKD_MAX, type SkdScores } from "@/lib/cpns";

const DESKTOP = "(min-width: 768px)";
const onMedia = (cb: () => void) => { const m = matchMedia(DESKTOP); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };

type Key = keyof SkdScores;
const FIELDS: { k: Key; label: string; hint: string }[] = [
  { k: "twk", label: "TWK", hint: "Benar × 5" },
  { k: "tiu", label: "TIU", hint: "Benar × 5" },
  { k: "tkp", label: "TKP", hint: "Jumlah poin" },
];

function validate(k: Key, raw: string): { value?: number; error: string } {
  if (raw.trim() === "") return { error: "" };
  const v = Number(raw);
  if (!Number.isInteger(v) || v < 0 || v > SKD_MAX[k]) return { error: `Isi 0 sampai ${SKD_MAX[k]}.` };
  if (k !== "tkp" && v % 5 !== 0) return { error: "Harus kelipatan 5, karena tiap jawaban benar bernilai 5." };
  return { value: v, error: "" };
}

export function SkdCalculator({ initialJenis }: { initialJenis?: string } = {}) {
  const defaultJenis = initialJenis && (SKD_JENIS_ORDER as readonly string[]).includes(initialJenis) ? initialJenis : "UMUM";
  const [jenis, setJenis] = useState(defaultJenis);
  const [vals, setVals] = useState<Record<Key, string>>({ twk: "", tiu: "", tkp: "" });
  const desktop = useSyncExternalStore(onMedia, () => matchMedia(DESKTOP).matches, () => false);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    // Di ponsel lambat, pengguna bisa mengetik sebelum JS aktif; ambil nilai yang sudah ada di kolom.
    const f = formRef.current;
    if (!f) return;
    const typed = Object.fromEntries(FIELDS.map(({ k }) => [k, (f.elements.namedItem(k) as HTMLInputElement).value])) as Record<Key, string>;
    if (FIELDS.some(({ k }) => typed[k])) setVals(typed);
    // ?jenis=... dari halaman detail formasi
    const preset = new URLSearchParams(location.search).get("jenis");
    if (preset && (SKD_JENIS_ORDER as readonly string[]).includes(preset)) setJenis(preset);
  }, []);
  const checks = Object.fromEntries(FIELDS.map(({ k }) => [k, validate(k, vals[k])])) as Record<Key, ReturnType<typeof validate>>;
  const hasError = FIELDS.some(({ k }) => checks[k].error);
  const complete = FIELDS.every(({ k }) => checks[k].value !== undefined);
  const res = !hasError && complete ? evaluateSkd(jenis, { twk: checks.twk.value!, tiu: checks.tiu.value!, tkp: checks.tkp.value! }) : null;

  return (
    <div className="calc">
      <form className="calc-form" ref={formRef} noValidate onSubmit={(e) => e.preventDefault()}>
        {desktop ? (
          <fieldset>
            <legend className="lbl">Jenis formasi</legend>
            <div className="seg">
              {SKD_JENIS_ORDER.map((j) => (
                <label key={j}><input type="radio" name="jenis" value={j} checked={jenis === j} onChange={() => setJenis(j)} /><span>{jenisLabel(j)}</span></label>
              ))}
            </div>
          </fieldset>
        ) : (
          <div>
            <label className="lbl" htmlFor="c-jenis">Jenis formasi</label>
            <select className="input" id="c-jenis" name="jenis" value={jenis} onChange={(e) => setJenis(e.target.value)}>
              {SKD_JENIS_ORDER.map((j) => (
                <option key={j} value={j}>{jenisLabel(j)}</option>
              ))}
            </select>
          </div>
        )}
        <div className="calc-inputs">
          {FIELDS.map(({ k, label, hint }) => (
            <div key={k} className="calc-item">
              <label className="lbl" htmlFor={`c-${k}`}>{label}</label>
              <div className="calc-field">
                <input
                  className="input num"
                  id={`c-${k}`}
                  name={k}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={3}
                  autoComplete="off"
                  placeholder="0"
                  aria-describedby={`h-${k} e-${k}`}
                  aria-invalid={Boolean(checks[k].error)}
                  value={vals[k]}
                  onChange={(e) => {
                    const clean = e.target.value.replace(/\D/g, "");
                    setVals((v) => ({ ...v, [k]: clean }));
                  }}
                />
                <span className="calc-max num" aria-hidden="true">/ {SKD_MAX[k]}</span>
              </div>
              <p className="hint" id={`h-${k}`}>{hint}</p>
              <p className="err" id={`e-${k}`}>{checks[k].error}</p>
            </div>
          ))}
        </div>
        <p className="note">Syarat {jenisLabel(jenis).toLowerCase()}: {ruleText(jenis)}.</p>
        <div><button className="btn btn-secondary" type="button" onClick={() => setVals({ twk: "", tiu: "", tkp: "" })}>Kosongkan</button></div>
      </form>
      <div className="calc-result" aria-live="polite">
        {hasError && <p className="verdict-big no">Periksa kembali isian yang ditandai.</p>}
        {!hasError && !res && <>
          <p className="verdict-big">Isi ketiga nilai untuk melihat hasil.</p>
          <p className="note">Nilai TWK dan TIU adalah jumlah jawaban benar dikali 5. Nilai TKP adalah jumlah poin 1 sampai 5 tiap soal.</p>
        </>}
        {res && <>
          <p className={`verdict-big ${res.pass ? "ok" : "no"}`}>{res.pass ? "Lolos ambang batas" : "Belum lolos ambang batas"}</p>
          <p className="calc-total num">{res.total.toLocaleString("id-ID")}<small> dari 550</small></p>
          <div className="verdicts">
            {res.checks.map((c) => (
              <div key={c.label} className={`verdict ${c.ok ? "ok" : "no"}`}>
                <span className="mark" aria-hidden="true">{c.ok ? "✓" : "✕"}</span>
                <p><b>{c.label} {c.got} {c.ok ? "lolos" : "belum lolos"}</b><span>Minimal {c.need}{c.ok ? "" : `, kurang ${c.need - c.got} poin`}</span></p>
              </div>
            ))}
          </div>
          <p className="note" style={{ marginTop: 14 }}>Lolos ambang batas berarti nilaimu ikut diperingkat. Kelulusan akhir tetap ditentukan peringkat dalam formasi yang kamu pilih.</p>
        </>}
      </div>
    </div>
  );
}
