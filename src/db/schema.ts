import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export type Persyaratan = { nama: string; mandatory: number };
export type TryoutOption = { id: string; text: string; score: number };
export type TryoutBreakdown = Record<string, [number, number]>;

export const formasi = pgTable(
  "formasi",
  {
    id: uuid().primaryKey(), // id dari SSCASN, kunci upsert
    eventId: uuid().notNull(),
    namaEvent: text().notNull(),
    instansi: text().notNull(),
    instansiSlug: text().notNull(),
    jenisPengadaan: text().notNull(),
    jenisFormasi: text().notNull(),
    jabatanKode: text().notNull(),
    namaJabatan: text().notNull(),
    lokasiFormasi: text().notNull(),
    pendidikan: text().array().notNull().default(sql`'{}'`),
    groupPendidikan: text().array().notNull().default(sql`'{}'`),
    jumlah: integer().notNull(),
    usiaMin: integer(),
    usiaMax: integer(),
    penghasilanMin: bigint({ mode: "number" }),
    penghasilanMax: bigint({ mode: "number" }),
    isButuhStr: boolean(),
    isDisabilitas: boolean(),
    jobdesc: text(),
    persyaratan: jsonb().$type<Persyaratan[]>().notNull(),
    raw: jsonb().notNull(),
    isActive: boolean().notNull().default(true),
    firstSeenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index().on(t.instansiSlug),
    index().on(t.lokasiFormasi),
    index().using("gin", t.pendidikan),
  ],
);

export const scrapeRuns = pgTable("scrape_runs", {
  id: serial().primaryKey(),
  source: text().notNull(),
  startedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp({ withTimezone: true }),
  status: text().notNull(), // ok | aborted | error
  fetched: integer(),
  inserted: integer(),
  updated: integer(),
  deactivated: integer(),
  error: text(),
});

/** Pesan dari formulir kontak, dibaca di dashboard admin. */
export const messages = pgTable(
  "messages",
  {
    id: serial().primaryKey(),
    topik: text().notNull(),
    nama: text(),
    email: text().notNull(),
    formasi: text(),
    pesan: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    handledAt: timestamp({ withTimezone: true }), // null = belum ditangani
  },
  (t) => [index().on(t.createdAt)],
);

/** Pelanggan kabar CPNS dari formulir langganan email. */
export const subscribers = pgTable("subscribers", {
  id: serial().primaryKey(),
  email: text().notNull().unique(),
  jurusan: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * Analitik pihak pertama: tampilan halaman & klik di situs publik. Tanpa cookie dan tanpa IP:
 * `visitor` = hash(IP + browser + kunci harian), jadi pengunjung tidak bisa dilacak lintas hari.
 */
export const events = pgTable(
  "events",
  {
    id: bigserial({ mode: "number" }).primaryKey(),
    ts: timestamp({ withTimezone: true }).notNull().defaultNow(),
    type: text().notNull(), // view | click
    path: text().notNull(), // halaman tempat kejadian, pathname + query
    visitor: text().notNull(),
    device: text().notNull(), // mobile | desktop
    ref: text(), // host situs perujuk, hanya untuk kunjungan dari luar
    target: text(), // klik: tujuan tautan
    label: text(), // klik: teks tombol/tautan
    instansi: text(), // diisi server dari formasi yang dilihat atau filter instansi
    jurusan: text(), // filter jurusan di pencarian
  },
  (t) => [index().on(t.ts), index().on(t.type, t.ts)],
);

/** Snapshot jumlah pelamar & submit per instansi dari rilis resmi BKN. */
export const pelamarSnapshots = pgTable(
  "pelamar_snapshots",
  {
    id: serial().primaryKey(),
    asOf: timestamp({ withTimezone: true }).notNull(),
    asOfLabel: text().notNull(),
    instansi: text().notNull(),
    pelamar: integer().notNull(),
    submit: integer().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.asOf), uniqueIndex().on(t.asOf, t.instansi)],
);

/** Akun peserta tryout SKD (terpisah total dari admin env). */
export const users = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  email: text().notNull().unique(),
  passwordHash: text().notNull(),
  displayName: text().notNull(),
  jurusan: text(),
  targetJenis: text().notNull().default("UMUM"),
  targetInstansi: text(),
  consentVersion: text().notNull(),
  consentAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** Sesi login peserta di DB (id = sha256(token) hex; token mentah hanya di cookie httpOnly). */
export const userSessions = pgTable(
  "user_sessions",
  {
    id: text().primaryKey(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
  },
  (t) => [index().on(t.userId)],
);

/** Bank soal orisinal Tryout SKD sesuai 21 sub-materi KepmenPANRB 674/2026. */
export const tryoutQuestions = pgTable(
  "tryout_questions",
  {
    id: serial().primaryKey(),
    code: text().notNull().unique(),
    subtest: text().notNull(), // twk | tiu | tkp
    subMateri: text().notNull(),
    stem: text().notNull(),
    media: text(),
    mediaAlt: text(),
    options: jsonb().$type<TryoutOption[]>().notNull(),
    explanation: text().notNull(),
    difficulty: integer().notNull().default(2), // 1 mudah | 2 sedang | 3 sulit
    source: text(),
    status: text().notNull().default("published"), // draft | published | retired
    version: integer().notNull().default(1),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.subtest, t.status)],
);

/** Paket tryout (simulasi penuh 110 soal atau diagnostik cepat 33 soal). */
export const tryoutPackages = pgTable("tryout_packages", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  description: text().notNull(),
  kind: text().notNull().default("sim"), // sim | diagnostik
  durationSec: integer().notNull().default(6000),
  questionCodes: text().array().notNull(),
  status: text().notNull().default("published"),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** Sesi pengerjaan tryout milik user (wajib login, deadline ditegakkan server). */
export const tryoutAttempts = pgTable(
  "tryout_attempts",
  {
    id: uuid().primaryKey().defaultRandom(),
    packageId: integer()
      .notNull()
      .references(() => tryoutPackages.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mode: text().notNull().default("sim"), // sim | sim130 | diagnostik | extra
    durationSec: integer(),
    attemptNo: integer().notNull().default(1),
    startedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    deadline: timestamp({ withTimezone: true }),
    submittedAt: timestamp({ withTimezone: true }),
    status: text().notNull().default("active"), // active | submitted | expired
    twk: integer(),
    tiu: integer(),
    tkp: integer(),
    total: integer(),
    twkSec: integer(),
    tiuSec: integer(),
    tkpSec: integer(),
    breakdown: jsonb().$type<TryoutBreakdown>(),
    blurCount: integer().notNull().default(0),
  },
  (t) => [
    uniqueIndex("tryout_attempts_active_user_pkg_idx")
      .on(t.userId, t.packageId)
      .where(sql`${t.status} = 'active'`),
    index("tryout_attempts_user_hist_idx").on(t.userId, t.submittedAt),
    index("tryout_attempts_rank_idx")
      .on(t.packageId, t.total, t.tkp, t.tiu, t.twk)
      .where(sql`${t.attemptNo} = 1 AND ${t.status} <> 'active'`),
  ],
);

/** Jawaban per soal (UPSERT kecil tiap autosave). */
export const tryoutAnswers = pgTable(
  "tryout_answers",
  {
    attemptId: uuid()
      .notNull()
      .references(() => tryoutAttempts.id, { onDelete: "cascade" }),
    questionId: integer()
      .notNull()
      .references(() => tryoutQuestions.id, { onDelete: "cascade" }),
    optionId: text(),
    firstOptionId: text(),
    flagged: boolean().notNull().default(false),
    seq: bigint({ mode: "number" }).notNull(),
    timeMs: integer().notNull().default(0),
    answeredAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.attemptId, t.questionId] })],
);
