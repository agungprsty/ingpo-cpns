import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export type Persyaratan = { nama: string; mandatory: number };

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
