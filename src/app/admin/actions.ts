"use server";

import { eq, sql } from "drizzle-orm";
import { refresh, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { login, logout, requireAdmin } from "@/lib/auth";
import { db } from "@/db";
import { formasi, messages, pelamarSnapshots } from "@/db/schema";
import { formatNumber } from "@/lib/format";
import { parsePelamarPaste } from "@/lib/pelamar";
import { runScrape } from "@/scraper/run";

export type FormState = { error?: string; message?: string };

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const res = await login(String(form.get("username") ?? ""), String(form.get("password") ?? ""));
  if ("error" in res) return { error: res.error };
  redirect("/admin");
}

export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}

/** Jalankan scrape sekarang (aksi admin). Sesi dicek ulang di sini, bukan hanya di halaman. */
export async function scrapeNowAction(): Promise<FormState> {
  await requireAdmin();
  const r = await runScrape();
  if (r.status === "ok") {
    revalidateTag("formasi", "max");
    return { message: `Selesai: ${r.fetched} baris diambil, ${r.inserted} baru, ${r.updated} diperbarui, ${r.deactivated} dinonaktifkan.` };
  }
  return { error: r.status === "aborted" ? `Dibatalkan pengaman: ${r.error}` : `Gagal: ${r.error}` };
}

/** Simpan snapshot baru jumlah pelamar & submit per instansi dari rilis BKN. */
export async function savePelamarAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const asOfLabel = String(form.get("asOfLabel") ?? "").trim().slice(0, 80);
  const asOfInput = String(form.get("asOf") ?? "").trim();
  const rawRows = String(form.get("rows") ?? "");
  if (!asOfLabel) return { error: "Keterangan waktu data BKN wajib diisi, misalnya 8 Des 2026 pukul 11.00 WIB." };

  const asOf = asOfInput ? new Date(`${asOfInput}:00+07:00`) : new Date();
  if (Number.isNaN(asOf.getTime())) return { error: "Format tanggal dan jam snapshot tidak valid." };

  const known = await db.execute<{ instansi: string }>(
    sql`select distinct instansi from ${formasi} where is_active and jenis_pengadaan = 'CPNS'`,
  );
  const parsed = parsePelamarPaste(rawRows, known.map((k) => k.instansi));
  if (!parsed.ok) return { error: parsed.error };

  await db.transaction(async (tx) => {
    await tx
      .insert(pelamarSnapshots)
      .values(parsed.rows.map((r) => ({ asOf, asOfLabel, ...r })))
      .onConflictDoUpdate({
        target: [pelamarSnapshots.asOf, pelamarSnapshots.instansi],
        set: { asOfLabel, pelamar: sql`excluded.pelamar`, submit: sql`excluded.submit` },
      });
  });

  revalidateTag("pelamar", "max");
  refresh();

  const totalPelamar = parsed.rows.reduce((a, r) => a + r.pelamar, 0);
  const totalSubmit = parsed.rows.reduce((a, r) => a + r.submit, 0);
  const warn = parsed.unmatched.length ? ` Catatan: ${parsed.unmatched.length} nama tidak cocok dengan instansi aktif (${parsed.unmatched.slice(0, 3).join(", ")}).` : "";
  return {
    message: `Tersimpan ${parsed.rows.length} instansi: ${formatNumber(totalPelamar)} pelamar dan ${formatNumber(totalSubmit)} submit (${asOfLabel}).${warn}`,
  };
}

/** Tandai pesan kontak sudah atau belum ditangani. */
export async function toggleMessageAction(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id < 1) return;
  await db.update(messages).set({ handledAt: form.get("done") === "1" ? new Date() : null }).where(eq(messages.id, id));
  refresh();
}
