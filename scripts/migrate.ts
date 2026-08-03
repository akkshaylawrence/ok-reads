import "dotenv/config";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "../src/db";

await migrate(db, { migrationsFolder: "drizzle" });
await pool.end();
console.log(JSON.stringify({ level: "info", event: "database_migrated" }));
