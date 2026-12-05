import { connection } from "next/server";
import { Suspense } from "react";
import { StislaShell } from "@/components/stisla-shell";
import { jenisLabel } from "@/lib/cpns";
import { requireUser } from "@/lib/user-auth";

/** Layout dashboard peserta bergaya Stisla, terpisah penuh dari header/footer situs publik. */
export default function UserLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="st-loading">Memuat ruang belajar...</div>}>
      <UserShellGate>{children}</UserShellGate>
    </Suspense>
  );
}

async function UserShellGate({ children }: { children: React.ReactNode }) {
  await connection();
  const user = await requireUser("/home");

  return (
    <StislaShell
      displayName={user.displayName}
      targetJenisLabel={jenisLabel(user.targetJenis)}
    >
      {children}
    </StislaShell>
  );
}
