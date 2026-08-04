"use client";

import { useEffect, useState } from "react";
import { BookPlus, LoaderCircle, Search } from "lucide-react";
import { useIsbnMetadata } from "@/hooks/use-book-metadata";
import { useCreateBook } from "@/hooks/use-book-mutations";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";

type Fields = { title: string; subtitle: string; authors: string; isbn: string; publisher: string; publishedDate: string; pageCount: string; description: string; language: string; genres: string; coverUrl: string; metadataSource: string; sourceId: string };
const empty: Fields = { title: "", subtitle: "", authors: "", isbn: "", publisher: "", publishedDate: "", pageCount: "", description: "", language: "", genres: "", coverUrl: "", metadataSource: "", sourceId: "" };

export function BookForm({ initialIsbn = "" }: { initialIsbn?: string }) {
  const [fields, setFields] = useState<Fields>({ ...empty, isbn: initialIsbn });
  const [searchIsbn, setSearchIsbn] = useState(initialIsbn);
  const [lookupMessage, setLookupMessage] = useState("");

  const metadataQuery = useIsbnMetadata(searchIsbn, {
    enabled: Boolean(searchIsbn.trim()),
  });

  const createBookMutation = useCreateBook();

  function update(name: keyof Fields, value: string) { setFields((current) => ({ ...current, [name]: value })); }

  function handleLookup(targetIsbn?: string) {
    const query = (targetIsbn ?? fields.isbn).trim();
    if (!query) {
      setLookupMessage("Enter an ISBN first.");
      return;
    }
    setLookupMessage("");
    setSearchIsbn(query);
  }

  useEffect(() => {
    if (metadataQuery.data) {
      const data = metadataQuery.data;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFields((current) => ({
        ...current,
        title: data.title ?? "",
        subtitle: data.subtitle ?? "",
        authors: (data.authors ?? []).join(", "),
        isbn: data.isbn13 ?? data.isbn10 ?? current.isbn,
        publisher: data.publisher ?? "",
        publishedDate: data.publishedDate ?? "",
        pageCount: data.pageCount ? String(data.pageCount) : "",
        description: data.description ?? "",
        language: data.language ?? "",
        genres: (data.genres ?? []).join(", "),
        coverUrl: data.coverUrl ?? "",
        metadataSource: data.source ?? "",
        sourceId: data.sourceId ?? "",
      }));
      const sourceName = data.source === "google-books" ? "Google Books" : "Open Library";
      setLookupMessage(`Metadata found via ${sourceName}. Review and correct anything before saving.`);
    }
  }, [metadataQuery.data]);

  useEffect(() => {
    if (metadataQuery.error) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLookupMessage((metadataQuery.error as Error).message ?? "No metadata found.");
    }
  }, [metadataQuery.error]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    createBookMutation.mutate(formData, {
      onError: (err) => {
        setLookupMessage(err.message ?? "Failed to add book.");
      },
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-medium tracking-tight">Look up an edition</h2>
          <p className="mt-1 text-sm text-muted-foreground">Open Library is checked first. Google Books is an optional fallback.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            name="isbn"
            aria-label="ISBN"
            value={fields.isbn}
            onChange={(e) => update("isbn", e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleLookup(fields.isbn);
              }
            }}
            placeholder="9780141439518"
            className="font-mono"
          />
          <Button type="button" variant="secondary" onClick={() => handleLookup(fields.isbn)} disabled={metadataQuery.isFetching}>
            {metadataQuery.isFetching ? <LoaderCircle className="size-4 animate-spin" /> : <Search className="size-4" />} Look up ISBN
          </Button>
        </div>
        {lookupMessage && <p className="mt-3 text-sm text-muted-foreground" role="status">{lookupMessage}</p>}
      </section>

      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="mb-6">
          <h2 className="text-lg font-medium tracking-tight">Book details</h2>
          <p className="mt-1 text-sm text-muted-foreground">Only the title is required. Imported fields always remain editable.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Title" name="title" required value={fields.title} onChange={update} />
          <Field label="Subtitle" name="subtitle" value={fields.subtitle} onChange={update} />
          <Field label="Authors" name="authors" value={fields.authors} onChange={update} hint="Separate multiple authors with commas." />
          <Field label="Publisher" name="publisher" value={fields.publisher} onChange={update} />
          <Field label="Published date" name="publishedDate" type="date" value={fields.publishedDate} onChange={update} />
          <Field label="Page count" name="pageCount" type="number" value={fields.pageCount} onChange={update} />
          <Field label="Language" name="language" value={fields.language} onChange={update} />
          <Field label="Genres" name="genres" value={fields.genres} onChange={update} hint="Separate genres with commas." />
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" value={fields.description} onChange={(e) => update("description", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="status">Add to shelf</Label>
            <select id="status" name="status" defaultValue="want_to_read" className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="want_to_read">Want to read</option>
              <option value="reading">Reading</option>
              <option value="read">Finished</option>
              <option value="paused">Paused</option>
              <option value="dnf">Did not finish</option>
            </select>
          </div>
        </div>
        <input type="hidden" name="coverUrl" value={fields.coverUrl} />
        <input type="hidden" name="metadataSource" value={fields.metadataSource} />
        <input type="hidden" name="sourceId" value={fields.sourceId} />
      </section>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={createBookMutation.isPending}>
          {createBookMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <BookPlus className="size-4" />} Add to library
        </Button>
      </div>
    </form>
  );
}

function Field({ label, name, value, onChange, hint, required, type = "text" }: { label: string; name: keyof Fields; value: string; onChange: (name: keyof Fields, value: string) => void; hint?: string; required?: boolean; type?: string }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} required={required} min={type === "number" ? 1 : undefined} value={value} onChange={(e) => onChange(name, e.target.value)} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
