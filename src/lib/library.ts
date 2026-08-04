import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { books, progressLogs, userBooks } from "@/db/schema";

export type LibraryStatus = "want_to_read" | "reading" | "read" | "paused" | "dnf";

export async function getLibrary(userId: string, filters: { query?: string; status?: string } = {}) {
  const query = filters.query?.trim();
  const conditions = [eq(userBooks.userId, userId)];
  if (filters.status && ["want_to_read", "reading", "read", "paused", "dnf"].includes(filters.status)) conditions.push(eq(userBooks.status, filters.status as LibraryStatus));
  if (query) conditions.push(or(
    ilike(books.title, `%${query}%`), ilike(books.isbn10, `%${query}%`), ilike(books.isbn13, `%${query}%`), ilike(books.publisher, `%${query}%`),
    sql<boolean>`exists (select 1 from book_authors search_ba join authors search_a on search_a.id = search_ba.author_id where search_ba.book_id = ${books.id} and search_a.name ilike ${`%${query}%`})`,
    sql<boolean>`exists (select 1 from book_genres search_bg join genres search_g on search_g.id = search_bg.genre_id where search_bg.book_id = ${books.id} and search_g.name ilike ${`%${query}%`})`,
  )!);
  return db.select({
    id: userBooks.id,
    bookId: books.id,
    title: books.title,
    subtitle: books.subtitle,
    isbn13: books.isbn13,
    publisher: books.publisher,
    pageCount: books.pageCount,
    coverPath: books.coverPath,
    status: userBooks.status,
    rating: userBooks.rating,
    review: userBooks.review,
    startedAt: userBooks.startedAt,
    finishedAt: userBooks.finishedAt,
    updatedAt: userBooks.updatedAt,
    authors: sql<string[]>`coalesce((select array_agg(a.name order by ba.position) from book_authors ba join authors a on a.id = ba.author_id where ba.book_id = ${books.id}), '{}')`,
    progressValue: sql<number | null>`(select pl.value from progress_logs pl where pl.user_book_id = ${userBooks.id} and pl.user_id = ${userId} order by pl.logged_at desc limit 1)`,
    progressUnit: sql<"pages" | "percent" | null>`(select pl.unit from progress_logs pl where pl.user_book_id = ${userBooks.id} and pl.user_id = ${userId} order by pl.logged_at desc limit 1)`,
  }).from(userBooks).innerJoin(books, eq(userBooks.bookId, books.id)).where(and(...conditions)).orderBy(desc(userBooks.updatedAt));
}

export async function getLibraryBook(userId: string, userBookId: string) {
  const [item] = await db.select({
    id: userBooks.id,
    bookId: books.id,
    title: books.title,
    subtitle: books.subtitle,
    isbn13: books.isbn13,
    publisher: books.publisher,
    pageCount: books.pageCount,
    coverPath: books.coverPath,
    status: userBooks.status,
    rating: userBooks.rating,
    review: userBooks.review,
    startedAt: userBooks.startedAt,
    finishedAt: userBooks.finishedAt,
    updatedAt: userBooks.updatedAt,
    authors: sql<string[]>`coalesce((select array_agg(a.name order by ba.position) from book_authors ba join authors a on a.id = ba.author_id where ba.book_id = ${books.id}), '{}')`,
    progressValue: sql<number | null>`(select pl.value from progress_logs pl where pl.user_book_id = ${userBooks.id} and pl.user_id = ${userId} order by pl.logged_at desc limit 1)`,
    progressUnit: sql<"pages" | "percent" | null>`(select pl.unit from progress_logs pl where pl.user_book_id = ${userBooks.id} and pl.user_id = ${userId} order by pl.logged_at desc limit 1)`,
  }).from(userBooks).innerJoin(books, eq(userBooks.bookId, books.id)).where(and(eq(userBooks.userId, userId), eq(userBooks.id, userBookId))).limit(1);

  if (!item) return null;
  const progress = await db.select().from(progressLogs).where(and(eq(progressLogs.userId, userId), eq(progressLogs.userBookId, userBookId))).orderBy(desc(progressLogs.loggedAt));
  return { ...item, progress };
}

export async function getLibraryStats(userId: string) {
  const [stats] = await db.select({
    total: sql<number>`count(*)::int`,
    reading: sql<number>`count(*) filter (where ${userBooks.status} = 'reading')::int`,
    read: sql<number>`count(*) filter (where ${userBooks.status} = 'read')::int`,
    pages: sql<number>`coalesce(sum(case when ${userBooks.status} = 'read' then ${books.pageCount} else 0 end), 0)::int`,
  }).from(userBooks).innerJoin(books, eq(userBooks.bookId, books.id)).where(eq(userBooks.userId, userId));
  return stats;
}

export function validateBookOwnership(sessionUserId: string, ownerUserId: string): boolean {
  if (!sessionUserId || !ownerUserId) return false;
  return sessionUserId === ownerUserId;
}

