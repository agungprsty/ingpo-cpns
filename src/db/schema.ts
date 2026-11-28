import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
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
