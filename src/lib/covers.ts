import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Covers are deliberately scoped to the application's mounted media directory.
const MEDIA_ROOT = path.join(process.cwd(), "media");
const ALLOWED_TYPES = new Map([["image/jpeg", ".jpg"], ["image/png", ".png"], ["image/webp", ".webp"]]);

export async function cacheCover(url?: string): Promise<string | null> {
  if (!url) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const type = response.headers.get("content-type")?.split(";")[0] ?? "";
    const extension = ALLOWED_TYPES.get(type);
    if (!response.ok || !extension) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > 5_000_000) return null;
    await mkdir(MEDIA_ROOT, { recursive: true });
    const filename = `${randomUUID()}${extension}`;
    await writeFile(path.join(MEDIA_ROOT, filename), bytes, { flag: "wx" });
    return filename;
  } catch { return null; }
}

export async function readCover(filename: string) {
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(filename)) return null;
  try { return await readFile(path.join(MEDIA_ROOT, filename)); } catch { return null; }
}

export function coverContentType(filename: string) {
  if (filename.endsWith(".png")) return "image/png";
  if (filename.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}
