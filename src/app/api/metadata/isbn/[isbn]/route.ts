import { lookupBookMetadata } from "@/lib/metadata";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ isbn: string }> }) {

  if (!await getSession()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { isbn } = await params;
    const metadata = await lookupBookMetadata(isbn);
    if (!metadata) return Response.json({ error: "No metadata found. You can add the book manually." }, { status: 404 });
    return Response.json(metadata);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Lookup failed" }, { status: 400 });
  }
}
