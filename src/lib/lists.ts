import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { books, listEntries, lists, userBooks } from "@/db/schema";

export function validateListOwnership(sessionUserId: string, ownerUserId: string): boolean {
  if (!sessionUserId || !ownerUserId) return false;
  return sessionUserId === ownerUserId;
}

export async function getListWithBooks(userId: string, listId: string) {
  const [list] = await db.select({
    id: lists.id,
    userId: lists.userId,
    name: lists.name,
    description: lists.description,
    createdAt: lists.createdAt,
  }).from(lists).where(and(eq(lists.id, listId), eq(lists.userId, userId))).limit(1);

  if (!list) return null;

  const entries = await db.select({
    userBookId: userBooks.id,
    bookId: books.id,
    title: books.title,
    subtitle: books.subtitle,
    authors: sql<string[]>`coalesce((select array_agg(a.name order by ba.position) from book_authors ba join authors a on a.id = ba.author_id where ba.book_id = ${books.id}), '{}')`,
    coverPath: books.coverPath,
    status: userBooks.status,
    rating: userBooks.rating,
    addedAt: listEntries.addedAt,
    position: listEntries.position,
  })
    .from(listEntries)
    .innerJoin(userBooks, eq(listEntries.userBookId, userBooks.id))
    .innerJoin(books, eq(userBooks.bookId, books.id))
    .where(eq(listEntries.listId, listId))
    .orderBy(desc(listEntries.addedAt));

  return { ...list, entries };
}
