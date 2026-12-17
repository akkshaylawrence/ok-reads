import { AuthShell } from "@/components/auth-shell";

export const metadata = { title: "Sign in" };

export default function Unauthorized() {
  return <AuthShell title="Sign in through Cloudflare Access" description="Ok Reads signs you in with Cloudflare Access."><p className="text-sm text-muted-foreground">Open Ok Reads through its public address and sign in there. This page appears when a request reaches the app without a signed-in identity.</p></AuthShell>;
}
