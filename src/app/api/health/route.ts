import { sql } from "drizzle-orm";
import { db } from "@/db";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
    return Response.json({ status: "healthy", database: "reachable", timestamp: new Date().toISOString() });
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "health_check_failed", message: error instanceof Error ? error.message : "unknown" }));
    return Response.json({ status: "unhealthy", database: "unreachable" }, { status: 503 });
  }
}
