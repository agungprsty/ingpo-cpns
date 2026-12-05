import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { tryoutAttempts, tryoutPackages } from "@/db/schema";
import { getCurrentUser } from "@/lib/user-auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const attempts = await db
    .select({
      id: tryoutAttempts.id,
      packageSlug: tryoutPackages.slug,
      packageTitle: tryoutPackages.title,
      mode: tryoutAttempts.mode,
      attemptNo: tryoutAttempts.attemptNo,
      status: tryoutAttempts.status,
      startedAt: tryoutAttempts.startedAt,
      submittedAt: tryoutAttempts.submittedAt,
      twk: tryoutAttempts.twk,
      tiu: tryoutAttempts.tiu,
      tkp: tryoutAttempts.tkp,
      total: tryoutAttempts.total,
      breakdown: tryoutAttempts.breakdown,
    })
    .from(tryoutAttempts)
    .innerJoin(tryoutPackages, eq(tryoutAttempts.packageId, tryoutPackages.id))
    .where(eq(tryoutAttempts.userId, user.id))
    .orderBy(desc(tryoutAttempts.startedAt));

  const payload = {
    exportedAt: new Date().toISOString(),
    profile: {
      email: user.email,
      displayName: user.displayName,
      targetJenis: user.targetJenis,
      jurusan: user.jurusan,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
    },
    attempts,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="data-akun-anticpns.json"',
      "Cache-Control": "no-store",
    },
  });
}
