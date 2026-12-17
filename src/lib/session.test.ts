import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const databaseUrl = process.env.TEST_DATABASE_URL;

type Session = typeof import("./session");
type Db = typeof import("@/db");
type Schema = typeof import("@/db/schema");

describe.skipIf(!databaseUrl)("resolveUser", () => {
  let session: Session;
  let dbModule: Db;
  let schema: Schema;

  beforeAll(async () => {
    vi.stubEnv("DATABASE_URL", databaseUrl!);
    dbModule = await import("@/db");
    schema = await import("@/db/schema");
    session = await import("./session");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    await migrate(dbModule.db, { migrationsFolder: "drizzle" });
  });

  beforeEach(async () => {
    const { sql } = await import("drizzle-orm");
    await dbModule.db.execute(sql`truncate "user", books cascade`);
  });

  afterAll(async () => {
    await dbModule?.pool.end();
    vi.unstubAllEnvs();
  });

  async function users() {
    return dbModule.db.select().from(schema.user);
  }

  it("creates a user named after the email's local part", async () => {
    const current = await session.resolveUser({ sub: "sub-new", email: "new.reader@example.com" });
    const rows = await users();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: current.id, ssoSub: "sub-new", email: "new.reader@example.com", name: "new.reader" });
    expect(current).toEqual({ id: rows[0].id, name: "new.reader", email: "new.reader@example.com" });
  });

  it("links an unlinked user by email and keeps its id, name, and reading data", async () => {
    const { db } = dbModule;
    await db.insert(schema.user).values({ id: "legacy-id", name: "Old Name", email: "Reader@Example.com" });
    const [book] = await db.insert(schema.books).values({ title: "Middlemarch" }).returning();
    await db.insert(schema.userBooks).values({ userId: "legacy-id", bookId: book.id, status: "reading" });

    const current = await session.resolveUser({ sub: "sub-reader", email: "reader@example.com" });

    expect(current).toMatchObject({ id: "legacy-id", name: "Old Name" });
    expect(await users()).toEqual([expect.objectContaining({ id: "legacy-id", ssoSub: "sub-reader" })]);
    const shelf = await db.select().from(schema.userBooks);
    expect(shelf).toEqual([expect.objectContaining({ userId: "legacy-id", bookId: book.id })]);
  });

  it("finds the user by sub on later requests without creating another row", async () => {
    const first = await session.resolveUser({ sub: "sub-repeat", email: "repeat@example.com" });
    const second = await session.resolveUser({ sub: "sub-repeat", email: "repeat@example.com" });
    expect(second.id).toBe(first.id);
    expect(await users()).toHaveLength(1);
  });

  it("follows an email change and keeps the name", async () => {
    const first = await session.resolveUser({ sub: "sub-moves", email: "before@example.com" });
    const after = await session.resolveUser({ sub: "sub-moves", email: "after@example.com" });
    expect(after).toEqual({ id: first.id, email: "after@example.com", name: "before" });
    expect(await users()).toEqual([expect.objectContaining({ id: first.id, email: "after@example.com", name: "before" })]);
  });

  it("resolves concurrent first requests to a single user", async () => {
    const identity = { sub: "sub-race", email: "race@example.com" };
    const results = await Promise.all(Array.from({ length: 8 }, () => session.resolveUser(identity)));
    expect(new Set(results.map((result) => result.id)).size).toBe(1);
    expect(await users()).toHaveLength(1);
  });

  it("refuses an email already linked to a different sub", async () => {
    await session.resolveUser({ sub: "sub-owner", email: "shared@example.com" });
    await expect(session.resolveUser({ sub: "sub-intruder", email: "shared@example.com" })).rejects.toThrow(/different SSO user/);
    expect(await users()).toEqual([expect.objectContaining({ ssoSub: "sub-owner" })]);
  });
});
