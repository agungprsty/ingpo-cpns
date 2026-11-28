"use client";

import { useActionState } from "react";
import { loginAction, scrapeNowAction, type FormState } from "@/app/admin/actions";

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
