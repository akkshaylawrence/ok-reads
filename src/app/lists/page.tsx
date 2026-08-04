import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { ListPlus } from "lucide-react";
import { createList } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { db } from "@/db";
import { listEntries, lists } from "@/db/schema";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Lists" }; export const dynamic = "force-dynamic";
export default async function ListsPage() {
  const user = await requireUser();
  const rows = await db.select({ id: lists.id, name: lists.name, description: lists.description, createdAt: lists.createdAt, entries: sql<number>`count(${listEntries.userBookId})::int` }).from(lists).leftJoin(listEntries, eq(lists.id, listEntries.listId)).where(eq(lists.userId, user.id)).groupBy(lists.id).orderBy(desc(lists.createdAt));
  return <main><p className="font-mono text-xs uppercase tracking-[.16em] text-primary">Curate your shelves</p><h1 className="mt-2 text-4xl font-medium tracking-[-0.045em]">Lists</h1><p className="mt-2 text-sm text-muted-foreground">Make collections for moods, themes, trips, or whatever helps you find the next book.</p><div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]"><section>{rows.length ? <div className="grid gap-4 sm:grid-cols-2">{rows.map((list) => <Link key={list.id} href={`/lists/${list.id}`} className="group"><Card className="transition-colors group-hover:border-primary/50"><CardHeader><CardTitle className="group-hover:text-primary">{list.name}</CardTitle><CardDescription>{list.description || "A personal collection"}</CardDescription></CardHeader><CardContent><p className="font-mono text-xs text-muted-foreground">{list.entries} {list.entries === 1 ? "book" : "books"}</p></CardContent></Card></Link>)}</div> : <Card><CardContent className="py-14 text-center"><h2 className="text-lg font-medium">No lists yet</h2><p className="mt-2 text-sm text-muted-foreground">Create your first collection using the form.</p></CardContent></Card>}</section><Card className="h-fit"><CardHeader><CardTitle>New list</CardTitle><CardDescription>You can add books from their detail pages.</CardDescription></CardHeader><CardContent><form action={createList} className="space-y-4"><div className="space-y-2"><Label htmlFor="name">Name</Label><Input id="name" name="name" required placeholder="Rainy day reads" /></div><div className="space-y-2"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" /></div><Button type="submit" className="w-full"><ListPlus className="size-4" /> Create list</Button></form></CardContent></Card></div></main>;
}
