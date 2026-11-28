"use server";

import { eq } from "drizzle-orm";
import { refresh, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { login, logout, requireAdmin } from "@/lib/auth";
import { db } from "@/db";
import { messages } from "@/db/schema";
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

/** Tandai pesan kontak sudah atau belum ditangani. */
export async function toggleMessageAction(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id < 1) return;
  await db.update(messages).set({ handledAt: form.get("done") === "1" ? new Date() : null }).where(eq(messages.id, id));
  refresh();
}
