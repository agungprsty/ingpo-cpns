"use server";

import { db } from "@/db";
import { messages, subscribers } from "@/db/schema";
import { createLimiter } from "@/lib/auth-core";
import { clientKey } from "@/lib/auth";
import { validateContact, validateSubscribe, type ContactErrors, type ContactValues } from "@/lib/contact";

export type ContactState = { ok?: boolean; error?: string; errors?: ContactErrors; values?: ContactValues };
export type SubscribeState = { ok?: boolean; error?: string; fieldError?: string; email?: string };

// shortcut: pembatas di memori proses, terhitung ulang saat container restart; ganti ke DB/Redis bila app dijalankan >1 instance.
const limiter = createLimiter(5, 10 * 60 * 1000);
const subLimiter = createLimiter(5, 10 * 60 * 1000);

export async function sendContact(_: ContactState, form: FormData): Promise<ContactState> {
  const { values, errors, data } = validateContact(Object.fromEntries(form));
  if (!data) return { errors, values };
  // Kolom jebakan tersembunyi: hanya bot yang mengisinya. Pura-pura berhasil, tidak disimpan.
  if (String(form.get("website") ?? "")) return { ok: true };
  const key = await clientKey();
  const wait = limiter.blockedFor(key);
  if (wait) return { error: `Terlalu banyak pesan dari jaringanmu. Coba lagi dalam ${Math.ceil(wait / 60000)} menit.`, values };
  limiter.fail(key); // catat sebelum await DB agar burst bersamaan tidak lolos batas
  try {
    await db.insert(messages).values(data);
  } catch (e) {
    console.error("gagal menyimpan pesan kontak", e);
    return { error: "Pesan belum terkirim karena gangguan server. Coba lagi beberapa saat lagi.", values };
  }
  return { ok: true };
}

export async function subscribeEmail(_: SubscribeState, form: FormData): Promise<SubscribeState> {
  const { email, error, data } = validateSubscribe(Object.fromEntries(form));
  if (!data) return { fieldError: error, email };
  if (String(form.get("website") ?? "")) return { ok: true };
  const key = await clientKey();
  const wait = subLimiter.blockedFor(key);
  if (wait) return { error: `Terlalu banyak percobaan dari jaringanmu. Coba lagi dalam ${Math.ceil(wait / 60000)} menit.`, email };
  subLimiter.fail(key);
  try {
    await db
      .insert(subscribers)
      .values(data)
      .onConflictDoUpdate({
        target: subscribers.email,
        set: { ...(data.jurusan ? { jurusan: data.jurusan } : {}), updatedAt: new Date() },
      });
  } catch (e) {
    console.error("gagal menyimpan langganan email", e);
    return { error: "Langganan belum tersimpan karena gangguan server. Coba lagi beberapa saat lagi.", email };
  }
  return { ok: true };
}
