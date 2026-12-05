import "server-only";

import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { tryoutAttempts, tryoutPackages } from "@/db/schema";

export type UserHomeActiveAttempt = {
  id: string;
  packageSlug: string;
  packageTitle: string;
  mode: string;
  startedAt: Date;
  deadline: Date | null;
};

export type UserHomeAttemptItem = {
  id: string;
  packageTitle: string;
  packageKind: string;
  mode: string;
  attemptNo: number;
  status: string;
  twk: number;
  tiu: number;
  tkp: number;
  total: number;
  submittedAt: Date | null;
};

export type UserHomePackageItem = {
  id: number;
  slug: string;
  title: string;
  description: string;
  kind: string;
  durationSec: number;
  questionCount: number;
};

export function formatTanggalID(d: Date | null) {
  if (!d) return "Baru saja";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

export async function getUserHomeData(userId: string) {
  const [activeRows, historyRows, packageRows] = await Promise.all([
    db
      .select({
        id: tryoutAttempts.id,
        packageSlug: tryoutPackages.slug,
        packageTitle: tryoutPackages.title,
        mode: tryoutAttempts.mode,
        startedAt: tryoutAttempts.startedAt,
        deadline: tryoutAttempts.deadline,
      })
      .from(tryoutAttempts)
      .innerJoin(tryoutPackages, eq(tryoutAttempts.packageId, tryoutPackages.id))
      .where(and(eq(tryoutAttempts.userId, userId), eq(tryoutAttempts.status, "active")))
      .orderBy(desc(tryoutAttempts.startedAt))
      .limit(1),
    db
      .select({
        id: tryoutAttempts.id,
        packageTitle: tryoutPackages.title,
        packageKind: tryoutPackages.kind,
        mode: tryoutAttempts.mode,
        attemptNo: tryoutAttempts.attemptNo,
        status: tryoutAttempts.status,
        twk: tryoutAttempts.twk,
        tiu: tryoutAttempts.tiu,
        tkp: tryoutAttempts.tkp,
        total: tryoutAttempts.total,
        submittedAt: tryoutAttempts.submittedAt,
      })
      .from(tryoutAttempts)
      .innerJoin(tryoutPackages, eq(tryoutAttempts.packageId, tryoutPackages.id))
      .where(and(eq(tryoutAttempts.userId, userId), ne(tryoutAttempts.status, "active")))
      .orderBy(desc(tryoutAttempts.submittedAt))
      .limit(50),
    db
      .select({
        id: tryoutPackages.id,
        slug: tryoutPackages.slug,
        title: tryoutPackages.title,
        description: tryoutPackages.description,
        kind: tryoutPackages.kind,
        durationSec: tryoutPackages.durationSec,
        questionCodes: tryoutPackages.questionCodes,
      })
      .from(tryoutPackages)
      .where(eq(tryoutPackages.status, "published"))
      .orderBy(tryoutPackages.id),
  ]);

  const completed: UserHomeAttemptItem[] = historyRows.map((r) => ({
    id: r.id,
    packageTitle: r.packageTitle,
    packageKind: r.packageKind,
    mode: r.mode,
    attemptNo: r.attemptNo,
    status: r.status,
    twk: r.twk ?? 0,
    tiu: r.tiu ?? 0,
    tkp: r.tkp ?? 0,
    total: r.total ?? 0,
    submittedAt: r.submittedAt,
  }));

  const best = completed.reduce<UserHomeAttemptItem | null>(
    (acc, item) => (!acc || item.total > acc.total ? item : acc),
    null,
  );

  const packages: UserHomePackageItem[] = packageRows.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    description: p.description,
    kind: p.kind,
    durationSec: p.durationSec,
    questionCount: p.questionCodes.length,
  }));

  return {
    activeAttempt: (activeRows[0] as UserHomeActiveAttempt | undefined) ?? null,
    completedCount: completed.length,
    bestAttempt: best,
    latestAttempt: completed[0] ?? null,
    recentAttempts: completed.slice(0, 5),
    allAttempts: completed,
    packages,
  };
}
