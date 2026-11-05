import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const databaseUrl = process.env.TEST_DATABASE_URL;
const GATE = "unit-test-gate-secret-0123456789abcdef";

type Session = typeof import("./session");
type Db = typeof import("@/db");
type Schema = typeof import("@/db/schema");

function headersFor(identity: { sub: string; email: string; name?: string; groups?: string[] }, gate: string | null = GATE) {
  return {
    ...(gate ? { "x-salt-sso-gate": gate } : {}),
    "x-authentik-uid": identity.sub,
    "x-authentik-email": identity.email,
    "x-authentik-username": identity.email.split("@")[0],
    "x-authentik-name": identity.name ?? "",
    "x-authentik-groups": (identity.groups ?? []).join("|"),
  };
}

describe.skipIf(!databaseUrl)("requireUser identity resolution", () => {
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

  it("creates a user for a new identity", async () => {
    const current = await session.userFromHeaders(headersFor({ sub: "sub-new", email: "New@Example.com", name: "New Reader" }), GATE);
    const rows = await users();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: current!.id, ssoSub: "sub-new", email: "new@example.com", name: "New Reader" });
    expect(current).toEqual({ id: rows[0].id, name: "New Reader", email: "new@example.com", role: "member" });
  });

  it("links a pre-SSO user by email and keeps its id and reading data", async () => {
    const { db } = dbModule;
    await db.insert(schema.user).values({ id: "legacy-id", name: "Old Name", email: "Reader@Example.com" });
    const [book] = await db.insert(schema.books).values({ title: "Middlemarch" }).returning();
    await db.insert(schema.userBooks).values({ userId: "legacy-id", bookId: book.id, status: "reading" });

    const current = await session.userFromHeaders(headersFor({ sub: "sub-reader", email: "reader@example.com", name: "Old Name" }), GATE);

    expect(current!.id).toBe("legacy-id");
    expect(await users()).toEqual([expect.objectContaining({ id: "legacy-id", ssoSub: "sub-reader" })]);
    const shelf = await db.select().from(schema.userBooks);
    expect(shelf).toEqual([expect.objectContaining({ userId: "legacy-id", bookId: book.id })]);
  });

  it("finds the user by sub on later requests without creating another row", async () => {
    const first = await session.userFromHeaders(headersFor({ sub: "sub-repeat", email: "repeat@example.com", name: "Repeat" }), GATE);
    const second = await session.userFromHeaders(headersFor({ sub: "sub-repeat", email: "repeat@example.com", name: "Repeat" }), GATE);
    expect(second!.id).toBe(first!.id);
    expect(await users()).toHaveLength(1);
  });

  it("syncs name and email when the identity changes", async () => {
    const first = await session.userFromHeaders(headersFor({ sub: "sub-moves", email: "before@example.com", name: "Before" }), GATE);
    const after = await session.userFromHeaders(headersFor({ sub: "sub-moves", email: "after@example.com", name: "After" }), GATE);
    expect(after).toMatchObject({ id: first!.id, email: "after@example.com", name: "After" });
    expect(await users()).toEqual([expect.objectContaining({ id: first!.id, email: "after@example.com", name: "After" })]);
  });

  it("derives admin from the ok-reads-admins group and member otherwise", async () => {
    const admin = await session.userFromHeaders(headersFor({ sub: "sub-role", email: "role@example.com", groups: ["readers", "ok-reads-admins"] }), GATE);
    const member = await session.userFromHeaders(headersFor({ sub: "sub-role", email: "role@example.com", groups: ["readers"] }), GATE);
    expect(admin!.role).toBe("admin");
    expect(member!.role).toBe("member");
    expect(member!.id).toBe(admin!.id);
  });

  it("returns no user and writes nothing without the gate secret", async () => {
    const identity = { sub: "sub-ungated", email: "ungated@example.com" };
    expect(await session.userFromHeaders(headersFor(identity, null), GATE)).toBeNull();
    expect(await session.userFromHeaders(headersFor(identity, "wrong-gate-secret-0123456789abcdefghij"), GATE)).toBeNull();
    expect(await users()).toHaveLength(0);
  });

  it("resolves concurrent first requests to a single user", async () => {
    const identity = headersFor({ sub: "sub-race", email: "race@example.com", name: "Race" });
    const results = await Promise.all(Array.from({ length: 8 }, () => session.userFromHeaders(identity, GATE)));
    expect(new Set(results.map((result) => result!.id)).size).toBe(1);
    expect(await users()).toHaveLength(1);
  });

  it("refuses an email already linked to a different sub", async () => {
    await session.userFromHeaders(headersFor({ sub: "sub-owner", email: "shared@example.com" }), GATE);
    await expect(session.userFromHeaders(headersFor({ sub: "sub-intruder", email: "shared@example.com" }), GATE)).rejects.toThrow(/different SSO user/);
    expect(await users()).toEqual([expect.objectContaining({ ssoSub: "sub-owner" })]);
  });
});
