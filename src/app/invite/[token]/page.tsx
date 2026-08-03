import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { auth, getValidInvitation } from "@/lib/auth";

export const metadata = { title: "Accept invitation" };
export const dynamic = "force-dynamic";

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  if (await auth.api.getSession({ headers: await headers() })) redirect("/library");
  const { token } = await params;
  const invite = await getValidInvitation(token);
  if (!invite) notFound();
  return <AuthShell title="You’re invited" description={`Create a private Ok Reads account for ${invite.email}.`}><AuthForm mode="invite" invitationToken={token} email={invite.email} /></AuthShell>;
}
