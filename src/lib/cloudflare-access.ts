import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from "jose";

export const ACCESS_TOKEN_HEADER = "cf-access-jwt-assertion";

export type Identity = { sub: string; email: string };
export type AccessConfig = { teamDomain: string; audience: string; keys: JWTVerifyGetKey };

let config: AccessConfig | undefined;

export function accessConfig(): AccessConfig {
  if (config) return config;
  const teamDomain = process.env.CF_ACCESS_TEAM_DOMAIN?.replace(/\/+$/, "");
  const audience = process.env.CF_ACCESS_AUD;
  if (!teamDomain || !audience) {
    throw new Error("CF_ACCESS_TEAM_DOMAIN and CF_ACCESS_AUD must be set. Copy both from the Access application in Cloudflare Zero Trust.");
  }
  config = { teamDomain, audience, keys: createRemoteJWKSet(new URL(`${teamDomain}/cdn-cgi/access/certs`)) };
  return config;
}

// Only a token signed by the team's Access keys for this application counts.
// A request that reaches the app without passing through Access (LAN, a tunnel
// route with no Access policy) has no such token.
export async function verifyAccessToken(token: string | null | undefined, { teamDomain, audience, keys }: AccessConfig): Promise<Identity | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, keys, { issuer: teamDomain, audience, algorithms: ["RS256"] });
    if (typeof payload.sub !== "string" || !payload.sub || typeof payload.email !== "string" || !payload.email) return null;
    return { sub: payload.sub, email: payload.email.toLowerCase() };
  } catch (error) {
    if (error instanceof errors.JOSEError && !(error instanceof errors.JWKSTimeout)) return null;
    throw error;
  }
}
