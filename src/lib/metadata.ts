import { isbn10To13, validateIsbn } from "./isbn";

export type BookMetadata = {
  title: string;
  subtitle?: string;
  authors: string[];
  publisher?: string;
  publishedDate?: string;
  pageCount?: number;
  description?: string;
  language?: string;
  isbn10?: string;
  isbn13?: string;
  genres: string[];
  coverUrl?: string;
  source: "open-library" | "google-books";
  sourceId: string;
  raw: unknown;
};

type OpenLibraryDoc = Record<string, unknown>;

export function normalizeOpenLibrary(doc: OpenLibraryDoc, requestedIsbn: string): BookMetadata | null {
  if (typeof doc.title !== "string" || !doc.title.trim()) return null;
  const isbn = Array.isArray(doc.isbn) ? doc.isbn.filter((v): v is string => typeof v === "string") : [];
  const isbn10 = isbn.find((v) => validateIsbn(v).valid && v.replace(/\D/g, "").length === 10);
  const isbn13 = isbn.find((v) => validateIsbn(v).valid && v.replace(/\D/g, "").length === 13) ?? isbn10To13(requestedIsbn) ?? undefined;
  const coverId = typeof doc.cover_i === "number" ? doc.cover_i : undefined;
  return {
    title: doc.title.trim(),
    subtitle: typeof doc.subtitle === "string" ? doc.subtitle : undefined,
    authors: Array.isArray(doc.author_name) ? doc.author_name.filter((v): v is string => typeof v === "string") : [],
    publisher: Array.isArray(doc.publisher) && typeof doc.publisher[0] === "string" ? doc.publisher[0] : undefined,
    publishedDate: typeof doc.first_publish_year === "number" ? `${doc.first_publish_year}-01-01` : undefined,
    pageCount: typeof doc.number_of_pages_median === "number" ? doc.number_of_pages_median : undefined,
    language: Array.isArray(doc.language) && typeof doc.language[0] === "string" ? doc.language[0] : undefined,
    isbn10,
    isbn13,
    genres: Array.isArray(doc.subject) ? doc.subject.filter((v): v is string => typeof v === "string").slice(0, 8) : [],
    coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : undefined,
    source: "open-library",
    sourceId: typeof doc.key === "string" ? doc.key : requestedIsbn,
    raw: doc,
  };
}

export function normalizeGoogleBooks(item: Record<string, unknown>, requestedIsbn: string): BookMetadata | null {
  const info = item.volumeInfo as Record<string, unknown> | undefined;
  if (!info || typeof info.title !== "string") return null;
  const identifiers = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers as Array<Record<string, unknown>> : [];
  const identifier = (type: string) => identifiers.find((entry) => entry.type === type)?.identifier;
  const images = info.imageLinks as Record<string, unknown> | undefined;
  return {
    title: info.title,
    subtitle: typeof info.subtitle === "string" ? info.subtitle : undefined,
    authors: Array.isArray(info.authors) ? info.authors.filter((v): v is string => typeof v === "string") : [],
    publisher: typeof info.publisher === "string" ? info.publisher : undefined,
    publishedDate: typeof info.publishedDate === "string" ? normalizeDate(info.publishedDate) : undefined,
    pageCount: typeof info.pageCount === "number" ? info.pageCount : undefined,
    description: typeof info.description === "string" ? info.description : undefined,
    language: typeof info.language === "string" ? info.language : undefined,
    isbn10: typeof identifier("ISBN_10") === "string" ? String(identifier("ISBN_10")) : undefined,
    isbn13: typeof identifier("ISBN_13") === "string" ? String(identifier("ISBN_13")) : isbn10To13(requestedIsbn) ?? undefined,
    genres: Array.isArray(info.categories) ? info.categories.filter((v): v is string => typeof v === "string") : [],
    coverUrl: typeof images?.thumbnail === "string" ? images.thumbnail.replace(/^http:/, "https:") : undefined,
    source: "google-books",
    sourceId: typeof item.id === "string" ? item.id : requestedIsbn,
    raw: item,
  };
}

export function normalizeDate(value: string) {
  if (/^\d{4}$/.test(value)) return `${value}-01-01`;
  if (/^\d{4}-\d{2}$/.test(value)) return `${value}-01`;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

async function fetchJson(url: string, timeoutMs = 5000): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Metadata provider returned ${response.status}`);
  return response.json();
}

export async function lookupBookMetadata(input: string): Promise<BookMetadata | null> {
  const validation = validateIsbn(input);
  if (!validation.valid) throw new Error(validation.message);

  const isbn10 = validation.kind === "isbn10" ? validation.isbn : undefined;
  const isbn13 = validation.kind === "isbn13" ? validation.isbn : (isbn10To13(validation.isbn) ?? undefined);
  const searchIsbns = Array.from(new Set([validation.isbn, isbn13, isbn10].filter((v): v is string => Boolean(v))));

  // 1. Try Open Library with primary and alternative ISBNs
  for (const isbn of searchIsbns) {
    try {
      const payload = (await fetchJson(
        `https://openlibrary.org/search.json?isbn=${isbn}&limit=1&fields=key,title,subtitle,author_name,publisher,first_publish_year,number_of_pages_median,language,isbn,subject,cover_i`
      )) as { docs?: OpenLibraryDoc[] };
      const normalized = payload.docs?.[0] && normalizeOpenLibrary(payload.docs[0], validation.isbn);
      if (normalized) return normalized;
    } catch {
      /* Fallthrough to next lookup strategy */
    }
  }

  // 2. Try Open Library general query fallback (only accept if returned doc contains requested ISBN)
  try {
    const payload = (await fetchJson(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(searchIsbns[0])}&limit=1&fields=key,title,subtitle,author_name,publisher,first_publish_year,number_of_pages_median,language,isbn,subject,cover_i`
    )) as { docs?: OpenLibraryDoc[] };
    if (payload.docs?.[0]) {
      const docIsbns = Array.isArray(payload.docs[0].isbn) ? payload.docs[0].isbn.filter((v): v is string => typeof v === "string") : [];
      const matchesSearchIsbn = searchIsbns.some((targetIsbn) =>
        docIsbns.some((docIsbn) => docIsbn.replace(/\D/g, "") === targetIsbn.replace(/\D/g, ""))
      );
      if (matchesSearchIsbn) {
        const normalized = normalizeOpenLibrary(payload.docs[0], validation.isbn);
        if (normalized) return normalized;
      }
    }
  } catch {
    /* Fallthrough to Google Books */
  }

  // 3. Fallback to Google Books API if API key is present
  const googleApiKey = process.env["GOOGLE_BOOKS_API_KEY"]?.trim();
  if (googleApiKey) {
    try {
      const apiKey = encodeURIComponent(googleApiKey);
      for (const isbn of searchIsbns) {
        const payload = (await fetchJson(
          `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}&maxResults=1&key=${apiKey}`
        )) as { items?: Record<string, unknown>[] };
        if (payload.items?.[0]) {
          const normalized = normalizeGoogleBooks(payload.items[0], validation.isbn);
          if (normalized) return normalized;
        }
      }
    } catch {
      /* Suppress provider rate limit / API errors */
    }
  }


  return null;
}

