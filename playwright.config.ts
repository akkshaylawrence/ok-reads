import { defineConfig, devices } from "@playwright/test";

const port = process.env.E2E_PORT ?? "9006";
const baseURL = `http://127.0.0.1:${port}`;
const gate = process.env.SALT_SSO_GATE ?? "e2e-only-gate-secret-0123456789abcdef";

export const e2eUser = { name: "E2E Reader", email: "e2e-reader@example.com" };

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  use: {
    baseURL,
    trace: "on-first-retry",
    extraHTTPHeaders: {
      "x-salt-sso-gate": gate,
      "x-authentik-uid": "e2e-reader",
      "x-authentik-email": e2eUser.email,
      "x-authentik-username": "e2e-reader",
      "x-authentik-name": e2eUser.name,
      "x-authentik-groups": "ok-reads-admins",
    },
  },
  webServer: { command: `pnpm exec next dev -p ${port}`, url: baseURL, env: { SALT_SSO_GATE: gate }, reuseExistingServer: !process.env.CI, timeout: 120_000 },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
