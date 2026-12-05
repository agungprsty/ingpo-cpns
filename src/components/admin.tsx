"use client";

import { useActionState } from "react";
import { loginAction, savePelamarAction, scrapeNowAction, type FormState } from "@/app/admin/actions";

export function LoginForm({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, {});
  return (
    <form className="admin-login" action={action} noValidate>
      {!configured && <p className="form-status error" role="alert">Admin belum dikonfigurasi. Isi ADMIN_USERNAME, ADMIN_PASSWORD, dan ADMIN_SESSION_SECRET minimal 32 karakter di env, lalu jalankan ulang aplikasi.</p>}
      <div>
        <label className="lbl" htmlFor="a-user">Username</label>
        <input className="input" id="a-user" name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
      </div>
      <div>
        <label className="lbl" htmlFor="a-pass">Kata sandi</label>
        <input className="input" id="a-pass" name="password" type="password" autoComplete="current-password" required />
      </div>
      <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Memeriksa…" : "Masuk"}</button>
      <p className={`form-status ${state.error ? "error" : ""}`} role="status" aria-live="polite">{state.error}</p>
    </form>
  );
}

export function ScrapeNow() {
  const [state, action, pending] = useActionState<FormState, FormData>(async () => scrapeNowAction(), {});
  return (
    <form action={action} className="scrape-now">
      <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Menjalankan scrape…" : "Jalankan scrape sekarang"}</button>
      <p className={`form-status ${state.error ? "error" : state.message ? "ok" : pending ? "info" : ""}`} role="status" aria-live="polite">
        {pending ? "Mengambil data dari SSCASN, bisa sampai 2 menit." : state.error ?? state.message}
      </p>
    </form>
  );
}

export function PelamarUpdateForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(savePelamarAction, {});
  return (
    <form action={action} className="pelamar-form">
      <div className="pelamar-form-row">
        <div>
          <label className="lbl" htmlFor="p-label">Keterangan waktu data BKN</label>
          <input className="input" id="p-label" name="asOfLabel" type="text" placeholder="8 Des 2026 pukul 11.00 WIB" required />
        </div>
        <div>
          <label className="lbl" htmlFor="p-asof">Tanggal dan jam snapshot WIB</label>
          <input className="input" id="p-asof" name="asOf" type="datetime-local" />
        </div>
      </div>
      <div>
        <label className="lbl" htmlFor="p-rows">Tempel tabel instansi, pelamar, dan submit</label>
        <textarea
          className="input pelamar-textarea"
          id="p-rows"
          name="rows"
          placeholder={"Kementerian Kehutanan\t97788\t36262\nKementerian Hukum\t67288\t28817"}
          required
        />
      </div>
      <div className="cta-row">
        <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan data pelamar BKN"}</button>
      </div>
      <p className={`form-status ${state.error ? "error" : state.message ? "ok" : ""}`} role="status" aria-live="polite">
        {state.error ?? state.message}
      </p>
    </form>
  );
}
