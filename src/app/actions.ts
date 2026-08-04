"use server";

import { and, eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { authors, bookAuthors, bookGenres, books, genres, invitations, listEntries, lists, progressLogs, readingGoals, userBooks } from "@/db/schema";
import { cacheCover } from "@/lib/covers";
import { createInvitationToken, hashToken } from "@/lib/invitations";
import { isbn10To13, validateIsbn } from "@/lib/isbn";
import { normalizeDate } from "@/lib/metadata";
import { computeReadingDates, normalizeRating } from "@/lib/reading";
import { requireUser } from "@/lib/session";

const statusSchema = z.enum(["want_to_read", "reading", "read", "paused", "dnf"]);

const bookFormSchema = z.object({
  title: z.string().trim().min(1).max(300),
  subtitle: z.string().trim().max(300).optional(),
  authors: z.string().trim().max(1000).default(""),
  isbn: z.string().trim().max(32).optional(),
  publisher: z.string().trim().max(300).optional(),
  publishedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  pageCount: z.coerce.number().int().positive().optional().or(z.literal("")),
  description: z.string().trim().max(20_000).optional(),
  language: z.string().trim().max(20).optional(),
  genres: z.string().trim().max(1000).default(""),
  coverUrl: z.string().url().optional().or(z.literal("")),
  metadataSource: z.string().max(50).optional(),
  sourceId: z.string().max(300).optional(),
  status: statusSchema.default("want_to_read"),
});

function optional(value: string | undefined) { return value?.trim() || null; }

export async function createBook(formData: FormData) {
  const owner = await requireUser();
  const rawData = Object.fromEntries(formData);
  if (typeof rawData.publishedDate === "string" && rawData.publishedDate.trim()) {
    rawData.publishedDate = normalizeDate(rawData.publishedDate.trim()) ?? rawData.publishedDate;
  }
  const parsed = bookFormSchema.safeParse(rawData);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid book details");
  const values = parsed.data;
  let isbn10: string | null = null; let isbn13: string | null = null;
  if (values.isbn) {
    const validation = validateIsbn(values.isbn);
    if (!validation.valid) throw new Error(validation.message);
    if (validation.kind === "isbn10") {
      isbn10 = validation.isbn;
      isbn13 = isbn10To13(validation.isbn);
    } else {
      isbn13 = validation.isbn;
    }
  }
  const coverPath = await cacheCover(values.coverUrl || undefined);

  const userBookId = await db.transaction(async (tx) => {
    const isbnConditions = [
      isbn13 ? eq(books.isbn13, isbn13) : null,
      isbn10 ? eq(books.isbn10, isbn10) : null,
    ].filter((c): c is NonNullable<typeof c> => c !== null);
    let [book] = isbnConditions.length ? await tx.select().from(books).where(or(...isbnConditions)).limit(1) : [];

    const isNewBook = !book;
    if (!book) [book] = await tx.insert(books).values({
      title: values.title, subtitle: optional(values.subtitle), isbn10, isbn13, publisher: optional(values.publisher),
      publishedDate: values.publishedDate || null, pageCount: values.pageCount === "" ? null : values.pageCount,
      description: optional(values.description), language: optional(values.language), coverPath,
      metadataSource: optional(values.metadataSource), sourceId: optional(values.sourceId),
    }).returning();

    if (isNewBook) {
      for (const [position, name] of values.authors.split(",").map((v) => v.trim()).filter(Boolean).entries()) {
        const normalizedName = name.toLocaleLowerCase();
        await tx.insert(authors).values({ name, normalizedName }).onConflictDoNothing({ target: authors.normalizedName });
        const [author] = await tx.select().from(authors).where(eq(authors.normalizedName, normalizedName)).limit(1);
        if (author) await tx.insert(bookAuthors).values({ bookId: book.id, authorId: author.id, position }).onConflictDoNothing();
      }
      for (const name of values.genres.split(",").map((v) => v.trim()).filter(Boolean)) {
        const normalizedName = name.toLocaleLowerCase();
        await tx.insert(genres).values({ name, normalizedName }).onConflictDoNothing({ target: genres.normalizedName });
        const [genre] = await tx.select().from(genres).where(eq(genres.normalizedName, normalizedName)).limit(1);
        if (genre) await tx.insert(bookGenres).values({ bookId: book.id, genreId: genre.id }).onConflictDoNothing();
      }
    }
    const [userBook] = await tx.insert(userBooks).values({ userId: owner.id, bookId: book.id, status: values.status }).onConflictDoUpdate({ target: [userBooks.userId, userBooks.bookId], set: { status: values.status, updatedAt: new Date() } }).returning();
    return userBook.id;
  });
  revalidatePath("/library");
  return { userBookId };
}

export async function updateReadingState(userBookId: string, formData: FormData) {
  const owner = await requireUser();
  const status = statusSchema.parse(formData.get("status"));
  const rawRating = String(formData.get("rating") ?? "");
  const rating = rawRating ? normalizeRating(Number(rawRating)) : null;
  const rawReview = String(formData.get("review") ?? "").trim();
  const review = z.string().max(10_000).parse(rawReview) || null;

  const [existing] = await db.select({ startedAt: userBooks.startedAt, finishedAt: userBooks.finishedAt })
    .from(userBooks).where(and(eq(userBooks.id, userBookId), eq(userBooks.userId, owner.id))).limit(1);
  if (!existing) throw new Error("Book not found");

  const reqStartedAt = formData.has("startedAt") ? String(formData.get("startedAt")) : undefined;
  const reqFinishedAt = formData.has("finishedAt") ? String(formData.get("finishedAt")) : undefined;

  const { startedAt, finishedAt } = computeReadingDates(
    status,
    { reqStartedAt, reqFinishedAt },
    existing
  );

  await db.update(userBooks).set({
    status, rating, review, startedAt, finishedAt, updatedAt: new Date(),
  }).where(and(eq(userBooks.id, userBookId), eq(userBooks.userId, owner.id)));
  revalidatePath("/library"); revalidatePath(`/library/${userBookId}`);
}

export async function deleteUserBook(userBookId: string) {
  const owner = await requireUser();
  await db.delete(userBooks).where(and(eq(userBooks.id, userBookId), eq(userBooks.userId, owner.id)));
  revalidatePath("/library");
  redirect("/library");
}

export async function logProgress(userBookId: string, formData: FormData) {
  const owner = await requireUser();
  const unit = z.enum(["pages", "percent"]).parse(formData.get("unit"));
  const value = z.coerce.number().int().min(0).parse(formData.get("value"));
  if (unit === "percent" && value > 100) throw new Error("Percentage cannot exceed 100.");
  const note = z.string().max(2000).parse(String(formData.get("note") ?? "").trim()) || null;
  const [owned] = await db.select({ id: userBooks.id }).from(userBooks).where(and(eq(userBooks.id, userBookId), eq(userBooks.userId, owner.id))).limit(1);
  if (!owned) throw new Error("Book not found.");
  await db.insert(progressLogs).values({ userId: owner.id, userBookId, unit, value, note });
  await db.update(userBooks).set({ updatedAt: new Date() }).where(eq(userBooks.id, userBookId));
  revalidatePath("/library"); revalidatePath(`/library/${userBookId}`);
}

export async function upsertGoal(formData: FormData) {
  const owner = await requireUser();
  const year = z.coerce.number().int().min(2000).max(2200).parse(formData.get("year"));
  const targetBooks = z.coerce.number().int().min(1).max(1000).parse(formData.get("targetBooks"));
  await db.insert(readingGoals).values({ userId: owner.id, year, targetBooks }).onConflictDoUpdate({ target: [readingGoals.userId, readingGoals.year], set: { targetBooks, updatedAt: new Date() } });
  revalidatePath("/library");
  revalidatePath("/profile");
}

export async function createList(formData: FormData) {
  const owner = await requireUser();
  const name = z.string().trim().min(1).max(100).parse(formData.get("name"));
  const description = z.string().trim().max(1000).parse(formData.get("description") ?? "") || null;
  const [existing] = await db.select({ id: lists.id }).from(lists).where(and(eq(lists.userId, owner.id), eq(lists.name, name))).limit(1);
  if (existing) throw new Error("A list with this name already exists.");
  await db.insert(lists).values({ userId: owner.id, name, description });
  revalidatePath("/lists");
}

export async function deleteList(listId: string) {
  const owner = await requireUser();
  await db.delete(lists).where(and(eq(lists.id, listId), eq(lists.userId, owner.id)));
  revalidatePath("/lists");
  redirect("/lists");
}

export async function removeBookFromList(listId: string, userBookId: string) {
  const owner = await requireUser();
  const [ownedList] = await db.select({ id: lists.id }).from(lists).where(and(eq(lists.id, listId), eq(lists.userId, owner.id))).limit(1);
  if (!ownedList) throw new Error("List not found.");
  await db.delete(listEntries).where(and(eq(listEntries.listId, listId), eq(listEntries.userBookId, userBookId)));
  revalidatePath("/lists"); revalidatePath(`/lists/${listId}`); revalidatePath(`/library/${userBookId}`);
}

export async function addBookToList(userBookId: string, formData: FormData) {
  const owner = await requireUser();
  const listId = z.string().uuid().parse(formData.get("listId"));
  const [ownedList] = await db.select({ id: lists.id }).from(lists).where(and(eq(lists.id, listId), eq(lists.userId, owner.id))).limit(1);
  const [ownedBook] = await db.select({ id: userBooks.id }).from(userBooks).where(and(eq(userBooks.id, userBookId), eq(userBooks.userId, owner.id))).limit(1);
  if (!ownedList || !ownedBook) throw new Error("List or book not found.");
  await db.insert(listEntries).values({ listId, userBookId }).onConflictDoNothing();
  revalidatePath("/lists"); revalidatePath(`/lists/${listId}`); revalidatePath(`/library/${userBookId}`);
}

export async function createInvitation(formData: FormData) {
  const owner = await requireUser();
  if (owner.role !== "admin") throw new Error("Administrator access required.");
  const email = z.string().email().parse(formData.get("email")).toLowerCase();
  const token = createInvitationToken();
  await db.insert(invitations).values({ email, tokenHash: hashToken(token), createdBy: owner.id, expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000) });
  redirect(`/admin?invitation=${encodeURIComponent(token)}`);
}
