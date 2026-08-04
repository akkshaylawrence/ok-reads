import { notFound } from "next/navigation";
import Link from "next/link";
import { BookOpen, Trash2, X } from "lucide-react";
import { deleteList, removeBookFromList } from "@/app/actions";
import { BookCover } from "@/components/book-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getListWithBooks } from "@/lib/lists";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";
const statusLabels: Record<string, string> = { want_to_read: "Want to read", reading: "Reading", read: "Read", paused: "Paused", dnf: "Did not finish" };

export default async function ListDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const list = await getListWithBooks(user.id, id);

  if (!list) notFound();

  return (
    <main>
      <Link href="/lists" className="text-sm text-muted-foreground hover:text-foreground">
        ← Back to lists
      </Link>
      <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-xs uppercase tracking-[.16em] text-primary">Collection</p>
          <h1 className="mt-1 text-4xl font-medium tracking-[-0.045em]">{list.name}</h1>
          {list.description && <p className="mt-2 text-sm text-muted-foreground">{list.description}</p>}
        </div>
        <form action={deleteList.bind(null, list.id)}>
          <Button type="submit" variant="outline" className="text-destructive hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="size-4" /> Delete list
          </Button>
        </form>
      </div>

      <section className="mt-8">
        {list.entries.length ? (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {list.entries.map((entry) => (
              <Card key={entry.userBookId} className="relative flex flex-col justify-between overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex gap-3">
                    <BookCover bookId={entry.bookId} title={entry.title} hasCover={Boolean(entry.coverPath)} className="w-16 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <Badge variant="outline" className="mb-1 text-[10px]">{statusLabels[entry.status]}</Badge>
                      <Link href={`/library/${entry.userBookId}`} className="line-clamp-2 text-sm font-medium hover:text-primary">
                        {entry.title}
                      </Link>
                      <p className="mt-1 truncate text-xs text-muted-foreground">{entry.authors.join(", ") || "Unknown author"}</p>
                    </div>
                  </div>
                </CardContent>
                <div className="border-t bg-muted/30 px-3 py-2 text-end">
                  <form action={removeBookFromList.bind(null, list.id, entry.userBookId)} className="inline">
                    <Button type="submit" variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground hover:text-destructive">
                      <X className="size-3.5" /> Remove
                    </Button>
                  </form>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center py-14 text-center">
              <BookOpen className="size-8 text-muted-foreground" />
              <h2 className="mt-3 text-lg font-medium">No books in this list</h2>
              <p className="mt-1 text-sm text-muted-foreground">Add books to this list from any book detail page in your library.</p>
              <Button asChild className="mt-4"><Link href="/library">Go to library</Link></Button>
            </CardContent>
          </Card>
        )}
      </section>
    </main>
  );
}
