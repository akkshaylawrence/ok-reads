import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { books, userBooks } from "@/db/schema";
import { coverContentType, readCover } from "@/lib/covers";
import { getSession } from "@/lib/session";

export async function GET(_request: Request, { params }: { params: Promise<{ bookId: string }> }) {
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const { bookId } = await params;
  const [owned] = await db.select({ coverPath: books.coverPath }).from(userBooks).innerJoin(books, eq(userBooks.bookId, books.id)).where(and(eq(userBooks.userId, session.user.id), eq(books.id, bookId))).limit(1);
  if (!owned?.coverPath) return new Response(null, { status: 404 });
  const cover = await readCover(owned.coverPath);
  if (!cover) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(cover), { headers: { "content-type": coverContentType(owned.coverPath), "cache-control": "private, max-age=86400" } });
}
