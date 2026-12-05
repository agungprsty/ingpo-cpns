"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Combobox, type Option } from "@/components/combobox";
import { SelectField } from "@/components/select-field";
import { ShareButton } from "@/components/share-button";
import {
  compareTwoInstansi,
  PENEMPATAN_PRESETS,
  type AdvisorInput,
  type AdvisorResult,
  type Prioritas,
  type SkbPref,
} from "@/lib/advisor";
import { jenisLabel, JENIS_ORDER } from "@/lib/cpns";
import { formatGaji, formatNumber, sameText } from "@/lib/format";
import { formatRatio, type InstansiCompetition } from "@/lib/pelamar";
import { formasiUrl } from "@/lib/url";

type Props = {
  pendidikanOpts: Option[];
  competition: InstansiCompetition[];
  initialInput: AdvisorInput;
  result: AdvisorResult | null;
  asOfLabel: string | null;
  initialA?: string;
  initialB?: string;
};

const PRIORITAS_OPTS: { key: Prioritas; title: string; desc: string }[] = [
  { key: "seimbang", title: "Seimbang", desc: "Gabungkan peluang rasio BKN, jumlah kursi, gaji, dan kemudahan SKB." },
  { key: "longgar", title: "Peluang paling longgar", desc: "Utamakan instansi dengan rasio pelamar BKN paling rendah." },
  { key: "gaji", title: "Gaji tertinggi", desc: "Utamakan kisaran penghasilan bulanan paling besar." },
  { key: "kursi", title: "Kuota kursi banyak", desc: "Utamakan jabatan dengan kursi besar agar tidak hanya 1 kursi." },
];

const PRIORITAS_LABEL: Record<Prioritas, string> = {
  seimbang: "Seimbang",
  longgar: "Peluang longgar",
  gaji: "Gaji tertinggi",
  kursi: "Kuota kursi banyak",
};

const QUICK_JURUSAN = ["SLTA SEDERAJAT", "S-1 HUKUM", "S-1 INFORMATIKA"];

const CUSTOM_LOC = "__custom__";

function cleanLokasi(raw: string, instansi: string): string {
  const parts = raw.split("|").map((s) => s.trim()).filter(Boolean);
  const withoutIns = parts.length > 1 && sameText(parts[0], instansi) ? parts.slice(1) : parts;
  const trimmed = withoutIns.length > 2 && /^direktorat jenderal/i.test(withoutIns[0]) ? withoutIns.slice(1) : withoutIns;
  return trimmed.join(", ");
}

function buildAdvisorUrl(inp: AdvisorInput): string {
  const sp = new URLSearchParams();
  if (inp.pendidikan.trim()) sp.set("jurusan", inp.pendidikan.trim());
  if (inp.umur) sp.set("umur", String(inp.umur));
  if (inp.jenis) sp.set("jenis", inp.jenis);
  if (inp.penempatan?.trim()) sp.set("penempatan", inp.penempatan.trim());
  if (inp.prioritas !== "seimbang") sp.set("prioritas", inp.prioritas);
  if (inp.skb !== "bebas") sp.set("skb", inp.skb);
  if (inp.punyaStr) sp.set("str", "ya");
  if (!inp.hindariSatuKursi) sp.set("kursi", "1");
  const qs = sp.toString();
  return qs ? `/bantu-pilih?${qs}` : "/bantu-pilih";
}

function isPresetLoc(val: string | undefined): boolean {
  if (!val) return true;
  return (PENEMPATAN_PRESETS as readonly string[]).some((p) => p.toLowerCase() === val.toLowerCase());
}

export function BantuPilihClient({
  pendidikanOpts,
  competition,
  initialInput,
  result,
  asOfLabel,
  initialA,
  initialB,
}: Props) {
  const router = useRouter();
  const hasResult = Boolean(initialInput.pendidikan && result);
  const [editing, setEditing] = useState(!hasResult);

  const [jurusan, setJurusan] = useState(initialInput.pendidikan);
  const [umur, setUmur] = useState(initialInput.umur ? String(initialInput.umur) : "");
  const [jenis, setJenis] = useState(initialInput.jenis ?? "");
  const [locSelect, setLocSelect] = useState(() => {
    if (!initialInput.penempatan) return "";
    const matched = PENEMPATAN_PRESETS.find((p) => p.toLowerCase() === initialInput.penempatan!.toLowerCase());
    return matched ?? CUSTOM_LOC;
  });
  const [customLoc, setCustomLoc] = useState(() => (isPresetLoc(initialInput.penempatan) ? "" : initialInput.penempatan ?? ""));
  const [prioritas, setPrioritas] = useState<Prioritas>(initialInput.prioritas);
  const [skb, setSkb] = useState<SkbPref>(initialInput.skb);
  const [punyaStr, setPunyaStr] = useState(initialInput.punyaStr);
  const [hindariSatuKursi, setHindariSatuKursi] = useState(initialInput.hindariSatuKursi);
  const [formErr, setFormErr] = useState("");

  // Section 2: Adu 2 instansi (langsung di bawah, tanpa perlu tab)
  const defaultA = competition.find((c) => c.nama === initialA)?.nama ?? competition[0]?.nama ?? "";
  const defaultB = competition.find((c) => c.nama === initialB && c.nama !== defaultA)?.nama
    ?? competition.find((c) => c.nama !== defaultA)?.nama
    ?? "";
  const [insA, setInsA] = useState(defaultA);
  const [insB, setInsB] = useState(defaultB);
  const [verdictOpen, setVerdictOpen] = useState(false);
  const [openRecs, setOpenRecs] = useState<Record<string, boolean>>({});

  const verdict = useMemo(() => {
    const a = competition.find((c) => c.nama === insA);
    const b = competition.find((c) => c.nama === insB);
    if (!a || !b || a.nama === b.nama) return null;
    return compareTwoInstansi(a, b);
  }, [competition, insA, insB]);

  const resolvedPenempatan = locSelect === CUSTOM_LOC ? customLoc.trim() : locSelect;
  const hasAdvanced = Boolean(umur || jenis || skb === "cat" || punyaStr || !hindariSatuKursi);

  const submitForm = (override?: Partial<AdvisorInput>) => {
    const pickedJur = (override?.pendidikan ?? jurusan).trim();
    if (!pickedJur) {
      setFormErr("Isi jurusan sesuai ijazah terlebih dahulu.");
      return;
    }
    setFormErr("");
    const parsedUmur = Number(umur);
    const nextInput: AdvisorInput = {
      pendidikan: pickedJur,
      umur: Number.isInteger(parsedUmur) && parsedUmur >= 15 && parsedUmur <= 70 ? parsedUmur : undefined,
      jenis: jenis || undefined,
      penempatan: (override?.penempatan ?? resolvedPenempatan).trim() || undefined,
      prioritas: override?.prioritas ?? prioritas,
      skb: override?.skb ?? skb,
      punyaStr: override?.punyaStr ?? punyaStr,
      hindariSatuKursi: override?.hindariSatuKursi ?? hindariSatuKursi,
    };
    setEditing(false);
    router.push(buildAdvisorUrl(nextInput), { scroll: false });
  };

  const activePrioDesc = PRIORITAS_OPTS.find((o) => o.key === prioritas)?.desc ?? "";
  const sharePath = buildAdvisorUrl(initialInput);
  const shareLoc = initialInput.penempatan ? ` penempatan ${initialInput.penempatan}` : "";

  return (
    <>
      <section className="section alt bp-sec" aria-labelledby="bp-form-title">
        <div className="wrap bp-stack">
          {hasResult && !editing ? (
            <div className="bp-summary-bar">
              <div className="bp-summary-meta">
                <p className="bp-summary-title">Profil pencarianmu</p>
                <p className="bp-summary-tags">
                  <span><b>{initialInput.pendidikan}</b></span>
                  {initialInput.penempatan && <span>{initialInput.penempatan}</span>}
                  {initialInput.umur && <span>{initialInput.umur} thn</span>}
                  <span>{PRIORITAS_LABEL[initialInput.prioritas]}</span>
                  {initialInput.skb === "cat" && <span>Full CAT</span>}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary bp-btn-sm"
                onClick={() => setEditing(true)}
              >
                Ubah kriteria
              </button>
            </div>
          ) : (
            <form
              className="bp-card"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                submitForm();
              }}
            >
              <div className="bp-card-head">
                <h2 id="bp-form-title">Carikan rekomendasi formasi</h2>
                <p className="bp-sub">Cukup isi jurusan, wilayah, dan prioritas utamamu. Opsi lanjutan bisa dibuka bila perlu.</p>
              </div>

              <div className="bp-fields">
                <Combobox
                  id="bp-jurusan"
                  name="jurusan"
                  label="Jurusan di ijazah"
                  placeholder="Ketik, misal S-1 HUKUM atau SLTA SEDERAJAT"
                  options={pendidikanOpts}
                  empty="Jurusan belum ditemukan. Coba ketik kata inti seperti HUKUM atau INFORMATIKA."
                  clearLabel="Hapus jurusan"
                  defaultValue={jurusan}
                  onChange={(val) => { setJurusan(val); if (val.trim()) setFormErr(""); }}
                />

                <div className="bp-row-2">
                  <SelectField
                    id="bp-penempatan"
                    label="Wilayah penempatan"
                    value={locSelect}
                    onChange={setLocSelect}
                    options={[
                      { value: "", label: "Semua wilayah Indonesia" },
                      ...PENEMPATAN_PRESETS.map((w) => ({ value: w, label: w })),
                      { value: CUSTOM_LOC, label: "Ketik kota atau provinsi lain…" },
                    ]}
                  />

                  <div>
                    <SelectField
                      id="bp-prioritas"
                      label="Prioritas utama"
                      value={prioritas}
                      onChange={(v) => setPrioritas(v as Prioritas)}
                      options={PRIORITAS_OPTS.map((opt) => ({ value: opt.key, label: opt.title }))}
                    />
                    <p className="bp-field-hint">{activePrioDesc}</p>
                  </div>
                </div>

                {locSelect === CUSTOM_LOC && (
                  <div>
                    <label className="lbl" htmlFor="bp-penempatan-custom">Nama kota atau provinsi</label>
                    <input
                      className="input"
                      id="bp-penempatan-custom"
                      type="text"
                      placeholder="Misal Lampung, Bandung, Surabaya, atau Makassar"
                      value={customLoc}
                      onChange={(e) => setCustomLoc(e.target.value)}
                    />
                  </div>
                )}

                <details className="bp-adv" open={hasAdvanced}>
                  <summary>Atur umur, jalur, SKB, dan STR</summary>
                  <div className="bp-adv-body">
                    <div className="bp-row-2">
                      <div>
                        <label className="lbl" htmlFor="bp-umur">Umur saat ini</label>
                        <input
                          className="input"
                          id="bp-umur"
                          type="number"
                          inputMode="numeric"
                          min={15}
                          max={70}
                          placeholder="Opsional, misal 25"
                          value={umur}
                          onChange={(e) => setUmur(e.target.value)}
                        />
                      </div>
                      <SelectField
                        id="bp-jenis"
                        label="Jalur formasi"
                        value={jenis}
                        onChange={setJenis}
                        options={[
                          { value: "", label: "Semua jalur" },
                          ...JENIS_ORDER.map((j) => ({ value: j, label: jenisLabel(j) })),
                        ]}
                      />
                    </div>

                    <div className="bp-row-2">
                      <SelectField
                        id="bp-skb"
                        label="Preferensi ujian SKB"
                        value={skb}
                        onChange={(v) => setSkb(v as SkbPref)}
                        options={[
                          { value: "bebas", label: "Bebas, semua jenis SKB" },
                          { value: "cat", label: "Utamakan Full CAT BKN" },
                        ]}
                      />
                      <SelectField
                        id="bp-str"
                        label="Kepemilikan STR aktif"
                        value={punyaStr ? "ya" : "tidak"}
                        onChange={(v) => setPunyaStr(v === "ya")}
                        options={[
                          { value: "tidak", label: "Tidak punya STR" },
                          { value: "ya", label: "Ya, punya STR aktif" },
                        ]}
                      />
                    </div>

                    <label className="bp-check">
                      <input
                        type="checkbox"
                        checked={hindariSatuKursi}
                        onChange={(e) => setHindariSatuKursi(e.target.checked)}
                      />
                      <span>Utamakan formasi dengan 2 kursi atau lebih</span>
                    </label>
                  </div>
                </details>
              </div>

              {formErr && <p className="err" role="alert">{formErr}</p>}

              <div className="bp-nav-row">
                <button type="submit" className="btn btn-primary">Carikan formasi terbaik</button>
                {hasResult && (
                  <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>Batal</button>
                )}
              </div>

              <div className="bp-quick-inline">
                <span>Coba cepat:</span>
                {QUICK_JURUSAN.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="bp-inline-link"
                    onClick={() => {
                      setJurusan(q);
                      submitForm({ pendidikan: q });
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </form>
          )}

          {hasResult && result && (
            <div className="bp-results" aria-live="polite">
              <div className="bp-results-head">
                <div>
                  <h2>Rekomendasi untuk {initialInput.pendidikan}</h2>
                  <p className="bp-results-sub">
                    Dari {formatNumber(result.totalEligible)} formasi cocok
                    {asOfLabel ? `, data BKN ${asOfLabel}.` : "."}
                  </p>
                </div>
                <ShareButton
                  title={`Rekomendasi CPNS 2026 ${initialInput.pendidikan}${shareLoc} | antiCPNS`}
                  text={`Cek rekomendasi formasi CPNS 2026 untuk lulusan ${initialInput.pendidikan}${shareLoc} di antiCPNS.`}
                  url={sharePath}
                  label="Bagikan"
                />
              </div>

              {result.relaxedNotes.length > 0 && (
                <div className="bp-note-box" role="note">
                  {result.relaxedNotes.map((n, i) => <p key={i}>{n}</p>)}
                </div>
              )}

              {result.recommendations.length === 0 ? (
                <div className="state">
                  <h3>Belum ada formasi yang cocok dengan kombinasi ini</h3>
                  <p>Coba tampilkan semua wilayah atau longgarkan filter umur dan jalur formasi.</p>
                  <div className="cta-row">
                    {initialInput.penempatan && (
                      <button
                        type="button"
                        className="btn btn-primary bp-btn-sm"
                        onClick={() => {
                          setLocSelect("");
                          setCustomLoc("");
                          submitForm({ penempatan: "" });
                        }}
                      >
                        Tampilkan semua wilayah Indonesia
                      </button>
                    )}
                    <button type="button" className="btn btn-secondary bp-btn-sm" onClick={() => setEditing(true)}>Ubah kriteria</button>
                    <Link className="btn btn-secondary bp-btn-sm" href={formasiUrl({ pendidikan: initialInput.pendidikan })}>Cek semua formasi</Link>
                  </div>
                </div>
              ) : (
                <ol className="bp-rec-list">
                  {result.recommendations.map((rec, idx) => {
                    const c = rec.candidate;
                    const gaji = formatGaji(c.penghasilanMin, c.penghasilanMax);
                    const loc = sameText(c.lokasiFormasi, c.instansi) ? null : cleanLokasi(c.lokasiFormasi, c.instansi);
                    const isOpen = Boolean(openRecs[c.id]);
                    const hasExtra = rec.reasons.length > 1 || rec.cautions.length > 0 || (loc !== null && loc.length > 65);
                    return (
                      <li key={c.id} className={`bp-rec${idx === 0 ? " is-top" : ""}`}>
                        <div className="bp-rec-head">
                          <span className="bp-rec-rank num">#{idx + 1}</span>
                          <span className="bp-rec-badge">{rec.badge}</span>
                          <span className="bp-rec-score num">Skor {rec.score}</span>
                        </div>
                        <h3>{c.namaJabatan}</h3>
                        <p className="bp-rec-ins">{c.instansi}</p>
                        {loc && <p className={`bp-rec-loc${isOpen ? "" : " is-clamp"}`}>{loc}</p>}

                        <dl className="bp-rec-specs">
                          <div>
                            <dt>Kursi</dt>
                            <dd className="num">{formatNumber(c.jumlah)}</dd>
                          </div>
                          <div>
                            <dt>Rasio instansi</dt>
                            <dd className={`num${rec.levelKey ? ` lvl-${rec.levelKey}` : ""}`}>
                              {rec.ratio !== null ? formatRatio(rec.ratio) : "Belum ada"}
                            </dd>
                          </div>
                          <div>
                            <dt>Penghasilan</dt>
                            <dd className="num">{gaji ?? "Belum ada"}</dd>
                          </div>
                          <div>
                            <dt>Tahap SKB</dt>
                            <dd>{rec.skb.fullCat ? "Full CAT" : "CAT + tes"}</dd>
                          </div>
                        </dl>

                        {!isOpen && rec.reasons[0] && (
                          <p className="bp-rec-preview">{rec.reasons[0]}</p>
                        )}

                        {isOpen && (
                          <>
                            {rec.reasons.length > 0 && (
                              <div className="bp-rec-why">
                                <p className="bp-rec-sub">Kenapa cocok</p>
                                <ul>{rec.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
                              </div>
                            )}
                            {rec.cautions.length > 0 && (
                              <div className="bp-rec-warn">
                                <p className="bp-rec-sub">Perlu diperhatikan</p>
                                <ul>{rec.cautions.map((w, i) => <li key={i}>{w}</li>)}</ul>
                              </div>
                            )}
                          </>
                        )}

                        <div className="bp-rec-foot">
                          {hasExtra && (
                            <button
                              type="button"
                              className="bp-verdict-toggle"
                              aria-expanded={isOpen}
                              onClick={() => setOpenRecs((cur) => ({ ...cur, [c.id]: !cur[c.id] }))}
                            >
                              {isOpen ? "Ringkas" : "Alasan & catatan"}
                            </button>
                          )}
                          <Link className={`bp-detail-cta${idx === 0 ? " is-primary" : ""}`} href={`/formasi/${c.id}`}>
                            <span>Cek detail</span>
                            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M5 10h10M11 6l4 4-4 4" />
                            </svg>
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}

              <div className="bp-results-foot">
                <Link className="text-link" href={formasiUrl({ pendidikan: initialInput.pendidikan, umur: initialInput.umur ? String(initialInput.umur) : undefined, jenis: initialInput.jenis })}>
                  Lihat seluruh {formatNumber(result.totalEligible)} formasi yang cocok di halaman Formasi
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="section bp-adu-sec" id="adu-instansi" aria-labelledby="bp-adu-title">
        <div className="wrap">
          <div className="bp-adu-head">
            <h2 id="bp-adu-title" className="h">Bimbang antara 2 instansi?</h2>
            <p className="bp-sub">Bandingkan rasio BKN, kuota kursi, kisaran gaji, dan jenis ujian SKB secara berdampingan.</p>
          </div>

          <div className="bp-adu-card">
            <div className="bp-adu-pickers">
              <SelectField
                id="bp-ins-a"
                label="Instansi A"
                value={insA}
                onChange={setInsA}
                options={competition.map((c) => ({ value: c.nama, label: c.nama, meta: c.ratio !== null ? formatRatio(c.ratio) : undefined }))}
              />
              <SelectField
                id="bp-ins-b"
                label="Instansi B"
                value={insB}
                onChange={setInsB}
                options={competition.map((c) => ({ value: c.nama, label: c.nama, meta: c.ratio !== null ? formatRatio(c.ratio) : undefined }))}
              />
            </div>

            {insA === insB ? (
              <p className="err" role="alert">Pilih 2 instansi yang berbeda untuk dibandingkan.</p>
            ) : verdict && (
              <div className="bp-verdict" aria-live="polite">
                <div className="bp-verdict-box">
                  <p className="bp-verdict-lead">{verdict.summary}</p>
                  {verdictOpen && (
                    <ul className="bp-verdict-points">
                      <li>{verdict.pickAIf}</li>
                      <li>{verdict.pickBIf}</li>
                    </ul>
                  )}
                  <button
                    type="button"
                    className="bp-verdict-toggle"
                    aria-expanded={verdictOpen}
                    onClick={() => setVerdictOpen((v) => !v)}
                  >
                    {verdictOpen ? "Ringkas kesimpulan" : "Baca alasan lengkap"}
                  </button>
                </div>

                <div className="bp-cmp-table" aria-label="Perbandingan 2 instansi">
                  <div className="bp-cmp-head">
                    <span>{verdict.a.nama}</span>
                    <span>{verdict.b.nama}</span>
                  </div>
                  {verdict.metrics.map((m) => (
                    <div key={m.label} className="bp-cmp-row">
                      <p className="bp-cmp-lbl">{m.label}</p>
                      <div className="bp-cmp-cells">
                        <span className={`num${m.winner === "a" ? " is-win" : ""}`}>{m.aText}</span>
                        <span className={`num${m.winner === "b" ? " is-win" : ""}`}>{m.bText}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bp-adu-actions">
                  <Link className="btn btn-primary bp-btn-sm" href={formasiUrl({ instansi: verdict.a.nama, pendidikan: initialInput.pendidikan || undefined })}>
                    Formasi {verdict.a.nama}
                  </Link>
                  <Link className="btn btn-secondary bp-btn-sm" href={formasiUrl({ instansi: verdict.b.nama, pendidikan: initialInput.pendidikan || undefined })}>
                    Formasi {verdict.b.nama}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
