import Link from "next/link";
import { BookForm } from "@/components/book-form";

export const metadata = { title: "Add a book" };

export default async function NewBookPage({ searchParams }: { searchParams: Promise<{ isbn?: string; q?: string }> }) {
  const params = await searchParams;
  const initialIsbn = params.isbn || params.q || "";
  return (
    <main className="mx-auto max-w-3xl">
      <Link href="/library" className="text-sm text-muted-foreground hover:text-foreground">← Back to library</Link>
      <p className="mt-8 font-mono text-xs uppercase tracking-[.16em] text-primary">New edition</p>
      <h1 className="mt-2 text-4xl font-medium tracking-[-0.045em]">Add a book</h1>
      <p className="mb-8 mt-2 text-sm text-muted-foreground">Start with an ISBN or enter the details yourself.</p>
      <BookForm initialIsbn={initialIsbn} />
    </main>
  );
}

