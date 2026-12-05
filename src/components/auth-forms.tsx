"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, registerAction, type AuthFormState } from "@/app/(auth)/actions";

const EMPTY: AuthFormState = {};

export function LoginCardForm({ nextPath }: { nextPath: string }) {
  const [state, action, pending] = useActionState(loginAction, EMPTY);
  const daftarHref = nextPath !== "/home" ? `/daftar?next=${encodeURIComponent(nextPath)}` : "/daftar";

  return (
    <div className="au-card">
      <div className="au-card-head">
        <span className="au-badge">Ruang Belajar SKD 2026</span>
        <h1>Masuk ke akunmu</h1>
        <p>Lanjutkan latihan tryout SKD, pantau skor ambang batas, dan cek target formasimu.</p>
      </div>
      <form className="au-form" action={action} noValidate>
        <input type="hidden" name="next" value={nextPath} />
        <div>
          <label className="lbl" htmlFor="login-email">Email</label>
          <input
            className="input"
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="nama@email.com"
          />
        </div>
        <div>
          <label className="lbl" htmlFor="login-pass">Kata sandi</label>
          <input
            className="input"
            id="login-pass"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Masukkan kata sandi"
          />
        </div>
        {state.error && <p className="auth-err" role="alert">{state.error}</p>}
        <button className="btn btn-primary auth-submit" type="submit" disabled={pending}>
          {pending ? "Memeriksa..." : "Masuk ke ruang belajar"}
        </button>
      </form>
      <div className="au-card-foot">
        <p>
          Belum punya akun? <Link className="text-link" href={daftarHref}>Daftar gratis</Link>
        </p>
        <p className="au-help">
          Lupa kata sandi? Hubungi kami lewat <Link className="text-link" href="/kontak">kontak</Link>.
        </p>
      </div>
    </div>
  );
}

export function RegisterCardForm({ nextPath }: { nextPath: string }) {
  const [state, action, pending] = useActionState(registerAction, EMPTY);
  const masukHref = nextPath !== "/home" ? `/masuk?next=${encodeURIComponent(nextPath)}` : "/masuk";

  return (
    <div className="au-card">
      <div className="au-card-head">
        <span className="au-badge">Gratis tanpa OTP</span>
        <h1>Daftar akun peserta</h1>
        <p>Buat akun dalam hitungan detik untuk mulai tryout SKD 2026 dan menyimpan riwayat nilaimu.</p>
      </div>
      <form className="au-form" action={action} noValidate>
        <input type="hidden" name="next" value={nextPath} />
        <div>
          <label className="lbl" htmlFor="reg-name">Nama panggilan</label>
          <input
            className="input"
            id="reg-name"
            name="displayName"
            type="text"
            autoComplete="name"
            maxLength={60}
            placeholder="Misal: Agung"
          />
        </div>
        <div>
          <label className="lbl" htmlFor="reg-email">Email</label>
          <input
            className="input"
            id="reg-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="nama@email.com"
          />
        </div>
        <div>
          <label className="lbl" htmlFor="reg-pass">Kata sandi</label>
          <input
            className="input"
            id="reg-pass"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            placeholder="Minimal 8 karakter"
          />
        </div>
        <div>
          <label className="lbl" htmlFor="reg-pass2">Ulangi kata sandi</label>
          <input
            className="input"
            id="reg-pass2"
            name="passwordConfirm"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            placeholder="Ketik ulang kata sandi"
          />
        </div>
        <label className="auth-consent" htmlFor="reg-consent">
          <input id="reg-consent" name="consent" type="checkbox" required />
          <span>
            Saya menyetujui <Link className="text-link" href="/privasi">kebijakan privasi</Link> dan menyatakan berusia 18 tahun ke atas atau sudah mendapat izin orang tua atau wali.
          </span>
        </label>
        {state.error && <p className="auth-err" role="alert">{state.error}</p>}
        <button className="btn btn-primary auth-submit" type="submit" disabled={pending}>
          {pending ? "Membuat akun..." : "Daftar dan masuk"}
        </button>
      </form>
      <div className="au-card-foot">
        <p>
          Sudah punya akun? <Link className="text-link" href={masukHref}>Masuk di sini</Link>
        </p>
      </div>
    </div>
  );
}
