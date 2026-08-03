import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { auth, hasUsers } from "@/lib/auth";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const existingSession = await auth.api.getSession({ headers: await headers() });
  if (existingSession) redirect("/library");
  const usersExist = await hasUsers();
  if (!usersExist) redirect("/setup");
  return <AuthShell title="Welcome back" description="Sign in to your private reading library." footer={<>Joining someone else’s library? Ask its administrator for an invitation.</>}><AuthForm mode="login" /></AuthShell>;
}
