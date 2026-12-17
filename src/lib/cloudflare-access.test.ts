import { beforeAll, describe, expect, it } from "vitest";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type CryptoKey, type JWTPayload } from "jose";
import { verifyAccessToken, type AccessConfig } from "./cloudflare-access";

const teamDomain = "https://team.cloudflareaccess.com";
const audience = "app-aud-tag";

let signingKey: CryptoKey;
let otherKey: CryptoKey;
let config: AccessConfig;

beforeAll(async () => {
  const pair = await generateKeyPair("RS256");
  signingKey = pair.privateKey;
  otherKey = (await generateKeyPair("RS256")).privateKey;
  config = { teamDomain, audience, keys: createLocalJWKSet({ keys: [{ ...(await exportJWK(pair.publicKey)), kid: "k1", alg: "RS256" }] }) };
});

function token(claims: JWTPayload = {}, { key = signingKey, expires = "5m" }: { key?: CryptoKey; expires?: string | number } = {}) {
  return new SignJWT({ sub: "sub-1", iss: teamDomain, aud: audience, email: "Reader@Example.com", ...claims })
    .setProtectedHeader({ alg: "RS256", kid: "k1" })
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(key);
}

describe("verifyAccessToken", () => {
  it("returns the subject and lowercased email from a valid token", async () => {
    expect(await verifyAccessToken(await token(), config)).toEqual({ sub: "sub-1", email: "reader@example.com" });
  });

  it("rejects a missing token", async () => {
    expect(await verifyAccessToken(null, config)).toBeNull();
    expect(await verifyAccessToken("", config)).toBeNull();
  });

  it("rejects a token for another Access application", async () => {
    expect(await verifyAccessToken(await token({ aud: "other-app" }), config)).toBeNull();
  });

  it("rejects a token from another team", async () => {
    expect(await verifyAccessToken(await token({ iss: "https://evil.cloudflareaccess.com" }), config)).toBeNull();
  });

  it("rejects a token signed by a key outside the team's set", async () => {
    expect(await verifyAccessToken(await token({}, { key: otherKey }), config)).toBeNull();
  });

  it("rejects an expired token", async () => {
    expect(await verifyAccessToken(await token({}, { expires: Math.floor(Date.now() / 1000) - 60 }), config)).toBeNull();
  });

  it("rejects a service token, which carries no email", async () => {
    expect(await verifyAccessToken(await token({ email: undefined }), config)).toBeNull();
  });

  it("rejects garbage", async () => {
    expect(await verifyAccessToken("not.a.jwt", config)).toBeNull();
  });
});
