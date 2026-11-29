import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";

// Satu pool per proses; disimpan di globalThis supaya HMR dev tidak membuka koneksi baru terus.
const g = globalThis as unknown as { pg?: ReturnType<typeof postgres> };
export const pg = (g.pg ??= postgres(process.env.DATABASE_URL!, { max: 10, onnotice: () => {} }));

export const db = drizzle(pg, { schema, casing: "snake_case" });
