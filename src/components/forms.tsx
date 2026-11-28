"use client";

import { useState, type FormEvent } from "react";
import { Combobox, type Option } from "./combobox";

// TODO(backend): set NEXT_PUBLIC_SUBSCRIBE_ENDPOINT / NEXT_PUBLIC_CONTACT_ENDPOINT agar data dikirim ke server.
// Tanpa endpoint, tidak ada yang disimpan atau dikirim, dan form mengatakannya terus terang.
const SUBSCRIBE_ENDPOINT = process.env.NEXT_PUBLIC_SUBSCRIBE_ENDPOINT;
const CONTACT_ENDPOINT = process.env.NEXT_PUBLIC_CONTACT_ENDPOINT;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Status = { kind: "" | "info" | "ok" | "error"; text: string };
const emailError = (v: string) => {
  if (!v) return "Isi alamat email.";
  if (!EMAIL_RE.test(v)) return "Format email belum benar, contoh: nama@gmail.com.";
  return "";
};

async function send(endpoint: string | undefined, payload: unknown, msgs: { ok: string; prototype: string }, set: (s: Status) => void, done: () => void) {
  if (!endpoint) { set({ kind: "info", text: msgs.prototype }); return; }
  set({ kind: "info", text: "Mengirim…" });
  try {
    const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    done();
    set({ kind: "ok", text: msgs.ok });
  } catch {
    set({ kind: "error", text: "Gagal mengirim. Periksa koneksi internet lalu coba lagi." });
  }
}

export function SubscribeForm({ id, title = "Dapatkan kabar formasi baru", pendidikan }: { id: string; title?: string; pendidikan?: Option[] }) {
  const [err, setErr] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "", text: "" });
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const typed = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    const msg = emailError(typed);
    setErr(msg);
    if (msg) { setStatus({ kind: "", text: "" }); document.getElementById(`${id}-email`)?.focus(); return; }
    const jurusan = String(new FormData(e.currentTarget).get("jurusan") ?? "").trim();
    setBusy(true);
    await send(SUBSCRIBE_ENDPOINT, { email: typed, jurusan }, {
      ok: "Terima kasih, kamu sudah terdaftar. Cek email untuk konfirmasi.",
      prototype: "Email sudah benar, tetapi belum disimpan: langganan belum aktif di versi prototipe ini.",
    }, setStatus, () => setFormKey((k) => k + 1));
    setBusy(false);
  };
  return (
    <form className="subscribe" id={id} noValidate aria-labelledby={`${id}-title`} onSubmit={submit} key={formKey}>
      <div className="sub-copy">
        <h2 id={`${id}-title`}>{title}</h2>
        <p>Kami kirim email saat ada formasi CPNS baru, perubahan jadwal seleksi, atau pengumuman penting. Tanpa spam, bisa berhenti kapan saja.</p>
      </div>
      <div className="sub-fields">
        <div>
          <label className="lbl" htmlFor={`${id}-email`}>Email</label>
          <input className="input" id={`${id}-email`} name="email" type="email" inputMode="email" autoComplete="email" placeholder="email@contoh.com" required
            aria-describedby={`${id}-err`} aria-invalid={Boolean(err)}
            onChange={(e) => { if (err) setErr(emailError(e.target.value.trim())); }} />
          <p className="err" id={`${id}-err`}>{err}</p>
        </div>
        {pendidikan && <Combobox id={`${id}-pend`} name="jurusan" label="Jurusan" placeholder="Opsional, agar kabar sesuai jurusanmu" options={pendidikan} empty="Tidak ada jurusan yang cocok." clearLabel="Hapus jurusan" />}
        <button className="btn btn-primary" type="submit" disabled={busy}>Langganan kabar CPNS</button>
        <p className={`form-status ${status.kind}`} role="status" aria-live="polite">{status.text}</p>
      </div>
    </form>
  );
}

const TOPICS = [["koreksi", "Koreksi data"], ["saran", "Saran"], ["kerja-sama", "Kerja sama"], ["lainnya", "Lainnya"]] as const;

export function ContactForm() {
  const [topik, setTopik] = useState("koreksi");
  const [errs, setErrs] = useState({ email: "", pesan: "" });
  const [status, setStatus] = useState<Status>({ kind: "", text: "" });
  const pesanError = (v: string) => (v.trim().length >= 20 ? "" : `Pesan terlalu pendek: ${v.trim().length} dari minimal 20 karakter.`);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const next = { email: emailError(String(fd.get("email") ?? "").trim()), pesan: pesanError(String(fd.get("pesan") ?? "")) };
    setErrs(next);
    if (next.email || next.pesan) { setStatus({ kind: "", text: "" }); document.getElementById(next.email ? "k-email" : "k-pesan")?.focus(); return; }
    await send(CONTACT_ENDPOINT, Object.fromEntries(fd), {
      ok: "Pesan terkirim. Terima kasih, kami akan membalas lewat email.",
      prototype: "Pesan sudah lengkap, tetapi belum terkirim: formulir belum terhubung ke server di versi prototipe ini.",
    }, setStatus, () => form.reset());
  };
  return (
    <form className="contact-form" id="form-kontak" noValidate aria-labelledby="form-title" onSubmit={submit}>
      <h2 className="h" id="form-title">Kirim pesan</h2>
      <fieldset>
        <legend className="lbl">Topik</legend>
        <div className="seg">
          {TOPICS.map(([v, l]) => <label key={v}><input type="radio" name="topik" value={v} checked={topik === v} onChange={() => setTopik(v)} /><span>{l}</span></label>)}
        </div>
      </fieldset>
      <div className="two">
        <div><label className="lbl" htmlFor="k-nama">Nama</label><input className="input" id="k-nama" name="nama" type="text" autoComplete="name" placeholder="Boleh dikosongkan" /></div>
        <div>
          <label className="lbl" htmlFor="k-email">Email</label>
          <input className="input" id="k-email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="email@contoh.com" required aria-describedby="k-email-err" aria-invalid={Boolean(errs.email)}
            onChange={(e) => { if (errs.email) setErrs((x) => ({ ...x, email: emailError(e.target.value.trim()) })); }} />
          <p className="err" id="k-email-err">{errs.email}</p>
        </div>
      </div>
      {topik === "koreksi" && <div><label className="lbl" htmlFor="k-link">Tautan atau kode formasi</label><input className="input" id="k-link" name="formasi" type="text" placeholder="Opsional, tempel tautan halaman formasi" /></div>}
      <div>
        <label className="lbl" htmlFor="k-pesan">Pesan</label>
        <textarea className="input" id="k-pesan" name="pesan" rows={6} placeholder="Tulis pesanmu di sini" required aria-describedby="k-pesan-hint k-pesan-err" aria-invalid={Boolean(errs.pesan)}
          onChange={(e) => { if (errs.pesan) setErrs((x) => ({ ...x, pesan: pesanError(e.target.value) })); }} />
        <p className="hint" id="k-pesan-hint">Minimal 20 karakter.</p>
        <p className="err" id="k-pesan-err">{errs.pesan}</p>
      </div>
      <div className="form-actions">
        <button className="btn btn-primary" type="submit">Kirim pesan</button>
        <p className={`form-status ${status.kind}`} role="status" aria-live="polite">{status.text}</p>
      </div>
    </form>
  );
}
