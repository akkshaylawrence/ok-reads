import { useQuery } from "@tanstack/react-query";

export type BookMetadata = {
  title?: string;
  subtitle?: string;
  authors?: string[];
  isbn10?: string;
  isbn13?: string;
  publisher?: string;
  publishedDate?: string;
  pageCount?: number;
  description?: string;
  language?: string;
  genres?: string[];
  coverUrl?: string;
  source?: string;
  sourceId?: string;
};

export function useIsbnMetadata(isbn: string, options?: { enabled?: boolean }) {
  const normalizedIsbn = isbn.trim();

  return useQuery<BookMetadata>({
    queryKey: ["metadata", "isbn", normalizedIsbn],
    queryFn: async () => {
      if (!normalizedIsbn) throw new Error("ISBN is required");
      const res = await fetch(`/api/metadata/isbn/${encodeURIComponent(normalizedIsbn)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to lookup metadata");
      }
      return data as BookMetadata;
    },
    enabled: Boolean(normalizedIsbn) && (options?.enabled ?? true),
    retry: false,
  });
}
