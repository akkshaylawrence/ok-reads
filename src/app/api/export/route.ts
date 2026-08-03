import { getLibrary } from "@/lib/library";
import { getSession } from "@/lib/session";

function csv(value: unknown) { return `"${String(value ?? "").replaceAll('"', '""')}"`; }

export async function GET() {
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const items = await getLibrary(session.user.id);
  const header = ["title", "authors", "isbn13", "publisher", "status", "rating", "review", "startedAt", "finishedAt"];
  const body = items.map((item) => [item.title, item.authors.join("; "), item.isbn13, item.publisher, item.status, item.rating ? item.rating / 2 : "", item.review, item.startedAt, item.finishedAt].map(csv).join(","));
  return new Response([header.join(","), ...body].join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="ok-reads-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" } });
}
