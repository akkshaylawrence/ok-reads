import { cache } from "react";
import { headers } from "next/headers";
import { unauthorized } from "next/navigation";
import { and, eq, isNull, sql } from "drizzle-orm";
import { getIdentity, hasGroup, type HeaderSource, type Identity } from "@salt/sso";
import { db } from "@/db";
import { user } from "@/db/schema";
import { ssoGateSecret } from "./sso-gate";

export const ADMIN_GROUP = "ok-reads-admins";

export type Role = "admin" | "member";
export type AppUser = { id: string; name: string; email: string; role: Role };

type UserRow = { id: string; name: string; email: string };
const columns = { id: user.id, name: user.name, email: user.email };

async function findBySub(sub: string): Promise<UserRow | undefined> {
  const [row] = await db.select(columns).from(user).where(eq(user.ssoSub, sub)).limit(1);
  return row;
}

// One-time link for accounts created before SSO. Only unlinked rows qualify, so
// a second Authentik account with a reused email cannot take over this one.
async function linkByEmail(identity: Identity): Promise<UserRow | undefined> {
  const [row] = await db.update(user)
    .set({ ssoSub: identity.sub, updatedAt: new Date() })
    .where(and(sql`lower(${user.email}) = ${identity.email}`, isNull(user.ssoSub)))
    .returning(columns);
  return row;
}

// A concurrent first request may win the insert; DO NOTHING lets the loser
// fall through to re-reading the winner's row.
async function insertUser(identity: Identity): Promise<UserRow | undefined> {
  const [row] = await db.insert(user)
    .values({ id: crypto.randomUUID(), name: identity.name, email: identity.email, ssoSub: identity.sub })
    .onConflictDoNothing()
    .returning(columns);
  return row;
}

async function syncProfile(row: UserRow, identity: Identity): Promise<UserRow> {
  if (row.name === identity.name && row.email === identity.email) return row;
  const [synced] = await db.update(user)
    .set({ name: identity.name, email: identity.email, updatedAt: new Date() })
    .where(eq(user.id, row.id))
    .returning(columns);
  return synced;
}

export async function resolveUser(identity: Identity): Promise<AppUser> {
  const row = await findBySub(identity.sub)
    ?? await linkByEmail(identity)
    ?? await insertUser(identity)
    ?? await findBySub(identity.sub);
  if (!row) throw new Error(`${identity.email} already belongs to an account linked to a different SSO user.`);
  const synced = await syncProfile(row, identity);
  return { ...synced, role: hasGroup(identity, ADMIN_GROUP) ? "admin" : "member" };
}

export async function userFromHeaders(source: HeaderSource, gateSecret: string): Promise<AppUser | null> {
  const identity = getIdentity(source, gateSecret);
  return identity ? resolveUser(identity) : null;
}

export const getUser = cache(async () => userFromHeaders(await headers(), ssoGateSecret()));

export async function requireUser(): Promise<AppUser> {
  const current = await getUser();
  if (!current) unauthorized();
  return current;
}
