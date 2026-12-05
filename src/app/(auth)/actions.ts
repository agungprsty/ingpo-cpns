"use server";

import { redirect } from "next/navigation";
import { loginUser, registerUser } from "@/lib/user-auth";
import { safeNextPath } from "@/lib/user-auth-core";

export type AuthFormState = { error?: string };

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? ""), "/home");

  const res = await loginUser({ email, password });
  if (!res.ok) return { error: res.error };
  redirect(next);
}

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const displayName = String(formData.get("displayName") ?? "");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const passwordConfirm = String(formData.get("passwordConfirm") ?? "");
  const consent = formData.get("consent") === "on";
  const next = safeNextPath(String(formData.get("next") ?? ""), "/home");

  const res = await registerUser({ email, password, passwordConfirm, displayName, consent });
  if (!res.ok) return { error: res.error };
  redirect(next);
}
