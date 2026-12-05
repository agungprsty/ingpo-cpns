"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { SKD_JENIS_ORDER } from "@/lib/cpns";
import { deleteUserAccount, logoutAllUserSessions, logoutUser, requireUser } from "@/lib/user-auth";
import { cleanDisplayName } from "@/lib/user-auth-core";

export type ProfileFormState = { ok?: boolean; message?: string; error?: string };

export async function updateProfileAction(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireUser("/home");
  const displayName = cleanDisplayName(String(formData.get("displayName") ?? ""), user.email);
  const rawJenis = String(formData.get("targetJenis") ?? "UMUM");
  const targetJenis = (SKD_JENIS_ORDER as readonly string[]).includes(rawJenis) ? rawJenis : "UMUM";
  const jurusanRaw = String(formData.get("jurusan") ?? "").trim().replace(/\s+/g, " ").slice(0, 120);
  const jurusan = jurusanRaw || null;

  await db
    .update(users)
    .set({ displayName, targetJenis, jurusan })
    .where(eq(users.id, user.id));

  revalidatePath("/home", "layout");
  revalidatePath("/", "layout");
  return { ok: true, message: "Profil target berhasil disimpan." };
}

export async function logoutAction() {
  await logoutUser();
  redirect("/masuk");
}

export async function logoutAllAction() {
  const user = await requireUser("/home");
  await logoutAllUserSessions(user.id);
  redirect("/masuk");
}

export async function deleteAccountAction() {
  const user = await requireUser("/home");
  await deleteUserAccount(user.id);
  redirect("/");
}
