"use server";

import { db } from "@/db";
import { messages } from "@/db/schema";
import { createLimiter } from "@/lib/auth-core";
import { clientKey } from "@/lib/auth";
import { validateContact, type ContactErrors, type ContactValues } from "@/lib/contact";

export type ContactState = { ok?: boolean; error?: string; errors?: ContactErrors; values?: ContactValues };

// shortcut: pembatas di memori proses, terhitung ulang saat container restart; ganti ke DB/Redis bila app dijalankan >1 instance.
const limiter = createLimiter(5, 10 * 60 * 1000);

export async function sendContact(_: ContactState, form: FormData): Promise<ContactState> {
  const { values, errors, data } = validateContact(Object.fromEntries(form));
  if (!data) return { errors, values };
  // Kolom jebakan tersembunyi: hanya bot yang mengisinya. Pura-pura berhasil, tidak disimpan.
  if (String(form.get("website") ?? "")) return { ok: true };
  const key = await clientKey();
  const wait = limiter.blockedFor(key);
  if (wait) return { error: `Terlalu banyak pesan dari jaringanmu. Coba lagi dalam ${Math.ceil(wait / 60000)} menit.`, values };
  try {
    await db.insert(messages).values(data);
  } catch (e) {
    console.error("gagal menyimpan pesan kontak", e);
    return { error: "Pesan belum terkirim karena gangguan server. Coba lagi beberapa saat lagi.", values };
  }
  limiter.fail(key); // setiap pesan terkirim dihitung
  return { ok: true };
}
