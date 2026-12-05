import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db } from "./db";
import { pelamarSnapshots } from "./db/schema";
import { BKN_INITIAL_AS_OF, BKN_INITIAL_LABEL, BKN_INITIAL_ROWS } from "./lib/pelamar";

await migrate(db, { migrationsFolder: "drizzle" }); // relatif ke cwd (= /app di container)

// Isi snapshot awal BKN 4 Des 2026 sekali saja bila tabel masih kosong.
const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(pelamarSnapshots);
if (n === 0) {
  await db
    .insert(pelamarSnapshots)
    .values(BKN_INITIAL_ROWS.map((r) => ({ asOf: BKN_INITIAL_AS_OF, asOfLabel: BKN_INITIAL_LABEL, ...r })))
    .onConflictDoNothing();
}
