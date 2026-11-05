import { AuthShell } from "@/components/auth-shell";

export const metadata = { title: "Sign in" };

export default function Unauthorized() {
  return <AuthShell title="Sign in through salt SSO" description="Ok Reads uses your salt SSO account."><p className="text-sm text-muted-foreground">Open Ok Reads through its salt SSO address and sign in there. This page appears when a request reaches the app without a signed-in identity.</p></AuthShell>;
}
