import { ssoGateSecret } from "./lib/sso-gate";

try {
  ssoGateSecret();
} catch (error) {
  // Next logs a failed register() and keeps serving 500s; exit so the container restarts visibly.
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
