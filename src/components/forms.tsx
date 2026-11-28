"use client";

import { useActionState, useState, type FormEvent } from "react";
import { sendContact, type ContactState } from "@/app/(site)/kontak/actions";
import { emailError, pesanError, TOPICS, validateContact, type ContactErrors } from "@/lib/contact";
import { Combobox, type Option } from "./combobox";

// TODO(backend): langganan belum punya server (butuh penyedia email untuk konfirmasi); tanpa
// NEXT_PUBLIC_SUBSCRIBE_ENDPOINT tidak ada yang dikirim, dan form mengatakannya terus terang.
const SUBSCRIBE_ENDPOINT = process.env.NEXT_PUBLIC_SUBSCRIBE_ENDPOINT;

type Status = { kind: "" | "info" | "ok" | "error"; text: string };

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

export function ContactForm() {
  const [topik, setTopik] = useState("koreksi");
  const [errs, setErrs] = useState<ContactErrors>({});
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContact, {});
  const err = { email: errs.email ?? state.errors?.email ?? "", pesan: errs.pesan ?? state.errors?.pesan ?? "" };
  const v = state.values; // isian dikembalikan server bila gagal, agar tidak hilang saat form di-reset React
  const status: Status = pending ? { kind: "info", text: "Mengirim…" }
    : state.ok ? { kind: "ok", text: "Pesan terkirim. Terima kasih, balasan akan dikirim ke emailmu." }
    : state.error ? { kind: "error", text: state.error } : { kind: "", text: "" };
  const check = (e: FormEvent<HTMLFormElement>) => {
    const r = validateContact(Object.fromEntries(new FormData(e.currentTarget)));
    setErrs(r.errors);
    if (r.data) return;
    e.preventDefault();
    document.getElementById(r.errors.email ? "k-email" : "k-pesan")?.focus();
  };
  return (
    <form className="contact-form" id="form-kontak" noValidate aria-labelledby="form-title" action={action} onSubmit={check}>
      <h2 className="h" id="form-title">Kirim pesan</h2>
      <fieldset>
        <legend className="lbl">Topik</legend>
        <div className="seg">
          {TOPICS.map(([val, l]) => <label key={val}><input type="radio" name="topik" value={val} checked={topik === val} onChange={() => setTopik(val)} /><span>{l}</span></label>)}
        </div>
      </fieldset>
      <div className="two">
        <div><label className="lbl" htmlFor="k-nama">Nama</label><input className="input" id="k-nama" name="nama" type="text" autoComplete="name" placeholder="Boleh dikosongkan" maxLength={100} defaultValue={v?.nama} /></div>
        <div>
          <label className="lbl" htmlFor="k-email">Email</label>
          <input className="input" id="k-email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="email@contoh.com" required aria-describedby="k-email-err" aria-invalid={Boolean(err.email)}
            defaultValue={v?.email} onChange={(e) => { if (err.email) setErrs((x) => ({ ...x, email: emailError(e.target.value.trim()) })); }} />
          <p className="err" id="k-email-err">{err.email}</p>
        </div>
      </div>
      {topik === "koreksi" && <div><label className="lbl" htmlFor="k-link">Tautan atau kode formasi</label><input className="input" id="k-link" name="formasi" type="text" placeholder="Opsional, tempel tautan halaman formasi" maxLength={300} defaultValue={v?.formasi} /></div>}
      <div>
        <label className="lbl" htmlFor="k-pesan">Pesan</label>
        <textarea className="input" id="k-pesan" name="pesan" rows={6} placeholder="Tulis pesanmu di sini" required aria-describedby="k-pesan-hint k-pesan-err" aria-invalid={Boolean(err.pesan)}
          defaultValue={v?.pesan} onChange={(e) => { if (err.pesan) setErrs((x) => ({ ...x, pesan: pesanError(e.target.value) })); }} />
        <p className="hint" id="k-pesan-hint">Minimal 20 karakter.</p>
        <p className="err" id="k-pesan-err">{err.pesan}</p>
      </div>
      {/* jebakan bot: tak terlihat dan tak bisa difokus pengguna */}
      <div className="hp" aria-hidden="true"><label>Situs web <input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={pending}>Kirim pesan</button>
        <p className={`form-status ${status.kind}`} role="status" aria-live="polite">{status.text}</p>
      </div>
      <p className="note">Pesan dan emailmu hanya dipakai untuk membalas pesan ini.</p>
    </form>
  );
}
