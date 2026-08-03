import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { okReadsPool?: Pool };

export const pool = globalForDb.okReadsPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: process.env.NODE_ENV === "production" ? 10 : 3,
});

if (process.env.NODE_ENV !== "production") globalForDb.okReadsPool = pool;

export const db = drizzle({ client: pool, schema });
