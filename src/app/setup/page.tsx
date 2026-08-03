import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { auth, hasUsers } from "@/lib/auth";

export const metadata = { title: "Set up" };
export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const existingSession = await auth.api.getSession({ headers: await headers() });
  if (existingSession) redirect("/library");
  if (await hasUsers()) redirect("/login");
  return <AuthShell title="Create your library" description="The first account becomes the administrator. Public registration closes immediately afterward."><AuthForm mode="setup" /></AuthShell>;
}
