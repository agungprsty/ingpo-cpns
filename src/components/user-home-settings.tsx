"use client";

import { useActionState, useState } from "react";
import { deleteAccountAction, logoutAllAction, updateProfileAction, type ProfileFormState } from "@/app/(user)/home/actions";
import { SelectField } from "@/components/select-field";
import { jenisLabel, SKD_JENIS_ORDER } from "@/lib/cpns";

type Props = {
  email: string;
  displayName: string;
  targetJenis: string;
  jurusan: string | null;
};

const EMPTY: ProfileFormState = {};
const JENIS_OPTIONS = SKD_JENIS_ORDER.map((v) => ({ value: v, label: jenisLabel(v) }));

export function UserHomeSettings({ email, displayName, targetJenis, jurusan }: Props) {
  const [jenis, setJenis] = useState(targetJenis);
  const [state, formAction, pending] = useActionState(updateProfileAction, EMPTY);

  return (
    <div className="uh-settings-grid">
      <form className="uh-card uh-profile-form" action={formAction}>
        <div className="uh-card-head">
          <h3>Profil target belajarmu</h3>
          <p className="uh-card-sub">Dipakai untuk menentukan standar ambang batas SKD dan pintasan Bantu Pilih.</p>
        </div>
        <div className="uh-form-fields">
          <div>
            <label className="lbl" htmlFor="u-name">Nama panggilan</label>
            <input
              className="input"
              id="u-name"
              name="displayName"
              type="text"
              defaultValue={displayName}
              maxLength={60}
              required
            />
          </div>
          <div>
            <input type="hidden" name="targetJenis" value={jenis} />
            <SelectField
              id="u-jenis"
              label="Jenis formasi target"
              value={jenis}
              options={JENIS_OPTIONS}
              onChange={setJenis}
            />
          </div>
          <div>
            <label className="lbl" htmlFor="u-jurusan">Jurusan di ijazah</label>
            <input
              className="input"
              id="u-jurusan"
              name="jurusan"
              type="text"
              defaultValue={jurusan ?? ""}
              maxLength={120}
              placeholder="Opsional, misal: S-1 Informatika"
            />
          </div>
        </div>
        {state.message && <p className="uh-ok" role="status">{state.message}</p>}
        {state.error && <p className="auth-err" role="alert">{state.error}</p>}
        <div className="uh-form-foot">
          <button className="btn btn-primary" type="submit" disabled={pending}>
            {pending ? "Menyimpan..." : "Simpan profil"}
          </button>
        </div>
      </form>

      <div className="uh-card uh-account-box">
        <div className="uh-card-head">
          <h3>Keamanan dan data akun</h3>
          <p className="uh-card-sub">Terdaftar dengan email <b>{email}</b>.</p>
        </div>
        <div className="uh-account-actions">
          <a className="btn btn-secondary" href="/api/akun/ekspor">
            Unduh salinan data JSON
          </a>
          <form action={logoutAllAction}>
            <button className="btn btn-secondary" type="submit">
              Keluar dari semua perangkat
            </button>
          </form>
        </div>
        <details className="uh-danger">
          <summary>Hapus akun secara permanen</summary>
          <p>Menghapus akun akan menghapus profil, semua sesi masuk, dan seluruh riwayat tryout secara permanen. Tindakan ini tidak bisa dibatalkan.</p>
          <form action={deleteAccountAction}>
            <button className="btn uh-btn-danger" type="submit">
              Ya, hapus akun saya sekarang
            </button>
          </form>
        </details>
      </div>
    </div>
  );
}
