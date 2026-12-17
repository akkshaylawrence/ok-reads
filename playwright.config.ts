import { defineConfig, devices } from "@playwright/test";
import { importJWK, SignJWT } from "jose";
import privateJwk from "./e2e/access-key.json" with { type: "json" };

const port = process.env.E2E_PORT ?? "9006";
const certsPort = process.env.ACCESS_CERTS_PORT ?? "9077";
const baseURL = `http://127.0.0.1:${port}`;
const teamDomain = `http://127.0.0.1:${certsPort}`;
const audience = "e2e-access-aud";

export const e2eUser = { name: "e2e-reader", email: "e2e-reader@example.com" };

const accessToken = await new SignJWT({ sub: "e2e-reader", email: e2eUser.email })
  .setProtectedHeader({ alg: "RS256", kid: privateJwk.kid })
  .setIssuer(teamDomain)
  .setAudience(audience)
  .setIssuedAt()
  .setExpirationTime("2h")
  .sign(await importJWK(privateJwk, "RS256"));

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  use: {
    baseURL,
    trace: "on-first-retry",
    extraHTTPHeaders: { "cf-access-jwt-assertion": accessToken },
  },
  webServer: [
    { command: "pnpm exec tsx e2e/access-certs.ts", url: `${teamDomain}/cdn-cgi/access/certs`, env: { ACCESS_CERTS_PORT: certsPort }, reuseExistingServer: false },
    { command: `pnpm exec next dev -p ${port}`, url: baseURL, env: { CF_ACCESS_TEAM_DOMAIN: teamDomain, CF_ACCESS_AUD: audience }, reuseExistingServer: !process.env.CI, timeout: 120_000 },
  ],
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
