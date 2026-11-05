import { notFound } from "next/navigation";
import Link from "next/link";
import { BookOpen, CalendarDays, Flag, Trash2 } from "lucide-react";
import { eq } from "drizzle-orm";
import { addBookToList, deleteUserBook, logProgress } from "@/app/actions";
import { BookCover } from "@/components/book-cover";
import { ReadingStateForm } from "@/components/reading-state-form";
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
const labels: Record<string, string> = { want_to_read: "Want to read", reading: "Reading", read: "Finished", paused: "Paused", dnf: "Did not finish" };

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(); const { id } = await params; const [item, personalLists] = await Promise.all([getLibraryBook(user.id, id), db.select({ id: lists.id, name: lists.name }).from(lists).where(eq(lists.userId, user.id))]); if (!item) notFound();
  const latest = item.progress[0]; const percent = latest ? progressPercent(latest.value, latest.unit, item.pageCount) : 0;
  return (
    <main>
      <Link href="/library" className="text-sm text-muted-foreground hover:text-foreground">← Back to library</Link>
      <section className="mt-4 grid gap-6 lg:grid-cols-[220px_1fr_340px]">
        <div>
          <BookCover bookId={item.bookId} title={item.title} hasCover={Boolean(item.coverPath)} priority />
          <div className="mt-3 text-center">
            <Badge variant="outline">{labels[item.status]}</Badge>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[.16em] text-primary">{item.isbn13 ?? "Personal edition"}</p>
            <h1 className="mt-2 text-3xl font-medium tracking-[-0.045em] lg:text-4xl">{item.title}</h1>
            {item.subtitle && <p className="mt-1 text-lg text-muted-foreground">{item.subtitle}</p>}
            <p className="mt-2 text-sm text-muted-foreground">{item.authors.join(", ") || "Unknown author"}</p>
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
              {item.publisher && <span className="inline-flex items-center gap-1.5"><BookOpen className="size-3.5" />{item.publisher}</span>}
              {item.startedAt && <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" />Started {item.startedAt}</span>}
              {item.finishedAt && <span className="inline-flex items-center gap-1.5"><Flag className="size-3.5" />Finished {item.finishedAt}</span>}
            </div>
          </div>

          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Log progress</CardTitle>
              <CardDescription className="text-xs">Add a timestamped entry to your reading history.</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <form action={logProgress.bind(null, id)} className="space-y-3">
                <div className="grid grid-cols-[1fr_100px] gap-2">
                  <Input name="value" type="number" min="0" required placeholder="120" />
                  <select name="unit" className="h-10 rounded-md border bg-background px-2 text-sm">
                    <option value="pages">Pages</option>
                    <option value="percent">Percent</option>
                  </select>
                </div>
                <Input name="note" placeholder="Optional note" />
                <Button type="submit" variant="secondary" size="sm" className="w-full">Log progress</Button>
              </form>
              {item.progress.length > 0 && (
                <ol className="mt-3 space-y-2 border-t pt-3 max-h-36 overflow-y-auto">
                  {item.progress.slice(0, 5).map((entry) => (
                    <li key={entry.id} className="flex justify-between gap-2 text-xs">
                      <span className="truncate">{entry.note || "Progress update"}</span>
                      <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{entry.value} {entry.unit}</span>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          {item.status === "reading" && (
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-sm">
                  <span>Reading progress</span>
                  <span className="font-mono text-muted-foreground">{percent}%</span>
                </div>
                <Progress value={percent} className="mt-2" />
                {latest && <p className="mt-1.5 text-xs text-muted-foreground">Latest: {latest.value} {latest.unit}</p>}
              </CardContent>
            </Card>
          )}
          {item.review && <blockquote className="border-s-2 border-primary/40 ps-4 text-sm italic leading-6 text-muted-foreground">{item.review}</blockquote>}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base">Reading state</CardTitle>
              <CardDescription className="text-xs">Update your shelf, rating, dates, and private review.</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <ReadingStateForm userBookId={id} initialStatus={item.status} initialRating={item.rating} initialStartedAt={item.startedAt} initialFinishedAt={item.finishedAt} initialReview={item.review} />
            </CardContent>
          </Card>

          {personalLists.length > 0 && (
            <Card>
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base">Add to a list</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <form action={addBookToList.bind(null, id)} className="flex gap-2">
                  <select name="listId" className="h-9 min-w-0 flex-1 rounded-md border bg-background px-3 text-xs">
                    {personalLists.map((list) => (
                      <option key={list.id} value={list.id}>{list.name}</option>
                    ))}
                  </select>
                  <Button type="submit" variant="secondary" size="sm">Add</Button>
                </form>
              </CardContent>
            </Card>
          )}

          <form action={deleteUserBook.bind(null, id)}>
            <Button type="submit" variant="ghost" size="sm" className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive">
              <Trash2 className="size-4" /> Remove from library
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
}
