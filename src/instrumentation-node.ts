import { accessConfig } from "./lib/cloudflare-access";

try {
  accessConfig();
} catch (error) {
  // Next logs a failed register() and keeps serving 500s; exit so the container restarts visibly.
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
