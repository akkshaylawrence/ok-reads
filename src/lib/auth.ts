import { count, eq } from "drizzle-orm";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import { authSchema, invitations, user } from "@/db/schema";
import { hashToken } from "./invitations";

const trustedOrigins = [
  process.env.BETTER_AUTH_URL,
  ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "").split(","),
].map((origin) => origin?.trim()).filter((origin): origin is string => Boolean(origin));

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema: authSchema }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins,
  session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
  emailAndPassword: { enabled: true, minPasswordLength: 10, maxPasswordLength: 128 },
  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "member", input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (newUser) => {
          const role = await db.transaction(async (tx) => {
            const [{ total }] = await tx.select({ total: count() }).from(user);
            return total === 0 ? "admin" : "member";
          });
          return { data: { ...newUser, role } };
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;
      const [{ total }] = await db.select({ total: count() }).from(user);
      if (total === 0) return;
      const token = ctx.headers?.get("x-okreads-invitation");
      const email = typeof ctx.body?.email === "string" ? ctx.body.email.toLowerCase() : "";
      if (!token || !email) throw new APIError("FORBIDDEN", { message: "A valid invitation is required." });
      const [invite] = await db.select().from(invitations).where(eq(invitations.tokenHash, hashToken(token))).limit(1);
      if (!invite || invite.kind !== "signup" || invite.email.toLowerCase() !== email || invite.usedAt || invite.expiresAt <= new Date()) {
        throw new APIError("FORBIDDEN", { message: "This invitation is invalid or has expired." });
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email" || !ctx.context.newSession) return;
      const token = ctx.headers?.get("x-okreads-invitation");
      if (token) await db.update(invitations).set({ usedAt: new Date() }).where(eq(invitations.tokenHash, hashToken(token)));
    }),
  },
  plugins: [nextCookies()],
  telemetry: { enabled: false },
});

export async function hasUsers() {
  const [{ total }] = await db.select({ total: count() }).from(user);
  return total > 0;
}

export async function getValidInvitation(token: string) {
  const [invite] = await db.select({ email: invitations.email, expiresAt: invitations.expiresAt, usedAt: invitations.usedAt, kind: invitations.kind })
    .from(invitations)
    .where(eq(invitations.tokenHash, hashToken(token)))
    .limit(1);
  return invite && invite.kind === "signup" && !invite.usedAt && invite.expiresAt > new Date() ? invite : null;
}
