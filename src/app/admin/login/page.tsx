import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin";
import { isAdmin, isAdminConfigured } from "@/lib/auth";

export const metadata: Metadata = { title: "Masuk" };

export default function Page() {
  return (
    <section className="page-head">
      <div className="wrap" style={{ maxWidth: 440 }}>
        <h1>Masuk admin</h1>
        <p className="lede-sm">Halaman ini hanya untuk pengelola ingpo-cpns.</p>
        <Suspense fallback={null}><Form /></Suspense>
      </div>
    </section>
  );
}

async function Form() {
  await connection();
  if (await isAdmin()) redirect("/admin");
  return <LoginForm configured={isAdminConfigured()} />;
}
