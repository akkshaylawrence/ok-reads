import { notFound } from "next/navigation";
import Link from "next/link";
import { BookOpen, CalendarDays, Flag } from "lucide-react";
import { eq } from "drizzle-orm";
import { addBookToList, logProgress, updateReadingState } from "@/app/actions";
import { BookCover } from "@/components/book-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { db } from "@/db";
import { lists } from "@/db/schema";
import { getLibraryBook } from "@/lib/library";
import { progressPercent } from "@/lib/reading";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";
const labels: Record<string, string> = { want_to_read: "Want to read", reading: "Reading", read: "Read", paused: "Paused", dnf: "Did not finish" };

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(); const { id } = await params; const [item, personalLists] = await Promise.all([getLibraryBook(user.id, id), db.select({ id: lists.id, name: lists.name }).from(lists).where(eq(lists.userId, user.id))]); if (!item) notFound();
  const latest = item.progress[0]; const percent = latest ? progressPercent(latest.value, latest.unit, item.pageCount) : 0;
  return <main><Link href="/library" className="text-sm text-muted-foreground hover:text-foreground">← Back to library</Link><section className="mt-8 grid gap-8 lg:grid-cols-[220px_1fr_360px]"><div><BookCover bookId={item.bookId} title={item.title} hasCover={Boolean(item.coverPath)} priority /><div className="mt-4 text-center"><Badge variant="outline">{labels[item.status]}</Badge></div></div>
    <div><p className="font-mono text-xs uppercase tracking-[.16em] text-primary">{item.isbn13 ?? "Personal edition"}</p><h1 className="mt-3 text-4xl font-medium tracking-[-0.045em] lg:text-5xl">{item.title}</h1>{item.subtitle && <p className="mt-2 text-xl text-muted-foreground">{item.subtitle}</p>}<p className="mt-4 text-base text-muted-foreground">{item.authors.join(", ") || "Unknown author"}</p><div className="mt-6 flex flex-wrap gap-4 text-sm text-muted-foreground">{item.publisher && <span className="inline-flex items-center gap-2"><BookOpen className="size-4" />{item.publisher}</span>}{item.startedAt && <span className="inline-flex items-center gap-2"><CalendarDays className="size-4" />Started {item.startedAt}</span>}{item.finishedAt && <span className="inline-flex items-center gap-2"><Flag className="size-4" />Finished {item.finishedAt}</span>}</div>{item.status === "reading" && <Card className="mt-8"><CardContent className="p-5"><div className="flex items-center justify-between text-sm"><span>Reading progress</span><span className="font-mono text-muted-foreground">{percent}%</span></div><Progress value={percent} className="mt-3" />{latest && <p className="mt-2 text-xs text-muted-foreground">Latest: {latest.value} {latest.unit}</p>}</CardContent></Card>}{item.review && <blockquote className="mt-8 border-s-2 border-primary/40 ps-5 text-base italic leading-8 text-muted-foreground">{item.review}</blockquote>}</div>
    <div className="space-y-5"><Card><CardHeader><CardTitle>Reading state</CardTitle><CardDescription>Update your shelf, rating, and private review.</CardDescription></CardHeader><CardContent><form action={updateReadingState.bind(null, id)} className="space-y-4"><div className="space-y-2"><Label htmlFor="status">Status</Label><select id="status" name="status" defaultValue={item.status} className="h-10 w-full rounded-md border bg-background px-3 text-sm">{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div><div className="space-y-2"><Label htmlFor="rating">Rating</Label><select id="rating" name="rating" defaultValue={item.rating ?? ""} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">Not rated</option>{Array.from({ length: 10 }, (_, index) => index + 1).map((value) => <option key={value} value={value}>{value / 2} stars</option>)}</select></div><div className="space-y-2"><Label htmlFor="review">Review</Label><Textarea id="review" name="review" defaultValue={item.review ?? ""} placeholder="What stayed with you?" /></div><Button type="submit" className="w-full">Save changes</Button></form></CardContent></Card>
      <Card><CardHeader><CardTitle>Log progress</CardTitle><CardDescription>Add a timestamped entry to your reading history.</CardDescription></CardHeader><CardContent><form action={logProgress.bind(null, id)} className="space-y-4"><div className="grid grid-cols-[1fr_120px] gap-3"><Input name="value" type="number" min="0" required placeholder="120" /><select name="unit" className="h-10 rounded-md border bg-background px-3 text-sm"><option value="pages">Pages</option><option value="percent">Percent</option></select></div><Input name="note" placeholder="Optional note" /><Button type="submit" variant="secondary" className="w-full">Log progress</Button></form>{item.progress.length > 0 && <ol className="mt-5 space-y-3 border-t pt-4">{item.progress.slice(0, 5).map((entry) => <li key={entry.id} className="flex justify-between gap-3 text-xs"><span>{entry.note || "Progress update"}</span><span className="shrink-0 font-mono text-[11px] text-muted-foreground">{entry.value} {entry.unit}</span></li>)}</ol>}</CardContent></Card>
      {personalLists.length > 0 && <Card><CardHeader><CardTitle>Add to a list</CardTitle></CardHeader><CardContent><form action={addBookToList.bind(null, id)} className="flex gap-2"><select name="listId" className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm">{personalLists.map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}</select><Button type="submit" variant="secondary">Add</Button></form></CardContent></Card>}</div>
  </section></main>;
}
