import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { MailPlus } from "lucide-react";
import { createInvitation } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { db } from "@/db";
import { invitations } from "@/db/schema";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Administration" }; export const dynamic = "force-dynamic";
export default async function AdminPage({ searchParams }: { searchParams: Promise<{ invitation?: string }> }) {
  const user = await requireUser(); if (user.role !== "admin") redirect("/library"); const params = await searchParams;
  const recent = await db.select().from(invitations).where(eq(invitations.createdBy, user.id)).orderBy(desc(invitations.createdAt)).limit(10);
  const invitationUrl = params.invitation ? `${process.env.BETTER_AUTH_URL ?? "http://localhost:9006"}/invite/${params.invitation}` : null;
  return <main><p className="font-mono text-xs uppercase tracking-[.16em] text-primary">Private access</p><h1 className="mt-2 text-4xl font-medium tracking-[-0.045em]">Administration</h1><p className="mt-2 text-sm text-muted-foreground">Invite people to this instance. Links expire after 48 hours and work once.</p>{invitationUrl && <Card className="mt-8 border-primary/30 bg-accent/40"><CardHeader><CardTitle>Invitation created</CardTitle><CardDescription>Copy this link now. Only a hash is stored, so it cannot be shown again.</CardDescription></CardHeader><CardContent><Input readOnly value={invitationUrl} className="font-mono text-xs" /></CardContent></Card>}<div className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr]"><Card className="h-fit"><CardHeader><CardTitle>Invite a reader</CardTitle><CardDescription>No email service is required; share the generated link yourself.</CardDescription></CardHeader><CardContent><form action={createInvitation} className="space-y-4"><div className="space-y-2"><Label htmlFor="email">Email address</Label><Input id="email" name="email" type="email" required placeholder="reader@example.com" /></div><Button className="w-full" type="submit"><MailPlus className="size-4" /> Create invitation</Button></form></CardContent></Card><Card><CardHeader><CardTitle>Recent invitations</CardTitle></CardHeader><CardContent>{recent.length ? <div className="divide-y">{recent.map((invite) => <div key={invite.id} className="flex items-center justify-between gap-4 py-3 text-sm"><div><p className="font-medium">{invite.email}</p><p className="mt-1 font-mono text-[11px] text-muted-foreground">Expires {invite.expiresAt.toISOString().slice(0, 16).replace("T", " ")} UTC</p></div><span className="text-xs text-muted-foreground">{invite.usedAt ? "Used" : invite.expiresAt < new Date() ? "Expired" : "Ready"}</span></div>)}</div> : <p className="text-sm text-muted-foreground">No invitations created yet.</p>}</CardContent></Card></div></main>;
}
