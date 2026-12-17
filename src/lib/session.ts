import { cache } from "react";
import { headers } from "next/headers";
import { unauthorized } from "next/navigation";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { ACCESS_TOKEN_HEADER, accessConfig, verifyAccessToken, type Identity } from "./cloudflare-access";

export type AppUser = { id: string; name: string; email: string };

const columns = { id: user.id, name: user.name, email: user.email };

async function findBySub(sub: string): Promise<AppUser | undefined> {
  const [row] = await db.select(columns).from(user).where(eq(user.ssoSub, sub)).limit(1);
  return row;
}

// One-time link for accounts with no Access identity yet. Only unlinked rows
// qualify, so a second Access identity with a reused email cannot take over this one.
async function linkByEmail(identity: Identity): Promise<AppUser | undefined> {
  const [row] = await db.update(user)
    .set({ ssoSub: identity.sub, updatedAt: new Date() })
    .where(and(sql`lower(${user.email}) = ${identity.email}`, isNull(user.ssoSub)))
    .returning(columns);
  return row;
}

// A concurrent first request may win the insert; DO NOTHING lets the loser
// fall through to re-reading the winner's row.
async function insertUser(identity: Identity): Promise<AppUser | undefined> {
  const [row] = await db.insert(user)
    .values({ id: crypto.randomUUID(), name: identity.email.split("@")[0], email: identity.email, ssoSub: identity.sub })
    .onConflictDoNothing()
    .returning(columns);
  return row;
}

// Access tokens carry no display name, so only the email follows the identity.
async function syncEmail(row: AppUser, identity: Identity): Promise<AppUser> {
  if (row.email === identity.email) return row;
  const [synced] = await db.update(user)
    .set({ email: identity.email, updatedAt: new Date() })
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
  return syncEmail(row, identity);
}

export const getUser = cache(async () => {
  const identity = await verifyAccessToken((await headers()).get(ACCESS_TOKEN_HEADER), accessConfig());
  return identity ? resolveUser(identity) : null;
});

export async function requireUser(): Promise<AppUser> {
  const current = await getUser();
  if (!current) unauthorized();
  return current;
}
