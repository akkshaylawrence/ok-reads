import Link from "next/link";
import { BookCheck, BookOpen, Library, Search } from "lucide-react";
import { BookCover } from "@/components/book-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { getLibrary, getLibraryStats } from "@/lib/library";
import { progressPercent } from "@/lib/reading";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Library" };
export const dynamic = "force-dynamic";

const statusLabels: Record<string, string> = { want_to_read: "Want to read", reading: "Reading", read: "Finished", paused: "Paused", dnf: "Did not finish" };

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const user = await requireUser(); const filters = await searchParams;
  const [items, stats] = await Promise.all([getLibrary(user.id, { query: filters.q, status: filters.status }), getLibraryStats(user.id)]);
  return <main><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="font-mono text-xs uppercase tracking-[.16em] text-primary">Your reading life</p><h1 className="mt-2 text-4xl font-medium tracking-[-0.045em]">Library</h1><p className="mt-2 text-sm text-muted-foreground">Every edition, note, and page—kept in one quiet place.</p></div><Button asChild><Link href="/library/new">Add a book</Link></Button></div>
    <section className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">{[{ label: "In your library", value: stats.total, icon: Library }, { label: "Reading now", value: stats.reading, icon: BookOpen }, { label: "Books finished", value: stats.read, icon: BookCheck }, { label: "Pages completed", value: stats.pages.toLocaleString(), icon: BookCheck }].map(({ label, value, icon: Icon }) => <Card key={label}><CardContent className="p-4 sm:p-5"><div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">{label}</span><Icon className="size-4 text-primary" /></div><p className="mt-3 font-mono text-2xl font-medium tabular-nums">{value}</p></CardContent></Card>)}</section>
    <form className="mt-8 flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row"><div className="relative flex-1"><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input name="q" defaultValue={filters.q} placeholder="Search title, ISBN, or publisher…" className="ps-9" /></div><select name="status" defaultValue={filters.status ?? ""} className="h-10 rounded-md border bg-background px-3 text-sm"><option value="">All statuses</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><Button type="submit" variant="secondary">Filter</Button></form>
    {items.length ? <section className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">{items.map((item) => { const percent = item.progressValue == null ? 0 : progressPercent(item.progressValue, item.progressUnit ?? "percent", item.pageCount); return <Link key={item.id} href={`/library/${item.id}`} className="group min-w-0"><BookCover bookId={item.bookId} title={item.title} hasCover={Boolean(item.coverPath)} className="transition-transform duration-200 group-hover:-translate-y-1" /><div className="mt-3"><Badge variant="outline" className="mb-2 text-[10px]">{statusLabels[item.status]}</Badge><h2 className="line-clamp-2 text-sm font-medium leading-5 group-hover:text-primary">{item.title}</h2><p className="mt-1 truncate text-xs text-muted-foreground">{item.authors.join(", ") || "Unknown author"}</p>{item.status === "reading" && <div className="mt-3"><Progress value={percent} /><p className="mt-1 font-mono text-[10px] text-muted-foreground">{percent}%</p></div>}</div></Link>; })}</section> : <Card className="mt-8"><CardContent className="flex flex-col items-center py-16 text-center"><span className="grid size-12 place-items-center rounded-full bg-accent text-primary"><BookOpen className="size-5" /></span><h2 className="mt-4 text-lg font-medium">{filters.q || filters.status ? "No matching books in your library" : "Your shelves are ready"}</h2><p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{filters.q || filters.status ? "Look up this book by ISBN to add it to your library, or clear your filters." : "Add a book by ISBN or enter its details manually to begin your reading journal."}</p><Button asChild className="mt-5"><Link href={filters.q ? `/library/new?isbn=${encodeURIComponent(filters.q)}` : "/library/new"}>{filters.q ? `Look up "${filters.q}" to add book` : "Add your first book"}</Link></Button></CardContent></Card>}
  </main>;
}

