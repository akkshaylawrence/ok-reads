import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import net from "node:net";
import dns from "node:dns/promises";

// Covers are deliberately scoped to the application's mounted media directory.
const MEDIA_ROOT = process.env.MEDIA_ROOT ? path.resolve(process.env.MEDIA_ROOT) : path.join(process.cwd(), "media");
const ALLOWED_TYPES = new Map([["image/jpeg", ".jpg"], ["image/png", ".png"], ["image/webp", ".webp"]]);

const ALLOWED_HOST_PATTERNS = [
  /^covers\.openlibrary\.org$/,
  /^[a-z0-9-]+\.covers\.openlibrary\.org$/,
  /^books\.google\.com$/,
  /^[a-z0-9-]+\.google\.com$/,
  /^[a-z0-9-]+\.googleapis\.com$/,
  /^[a-z0-9-]+\.ssl-images-amazon\.com$/,
  /^[a-z0-9-]+\.media-amazon\.com$/,
  /^[a-z0-9-]+\.goodreads\.com$/,
  /^[a-z0-9-]+\.gr-assets\.com$/,
];

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::") return true;
    if (lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd")) return true;
    return false;
  }
  return true;
}

export async function isSafeCoverUrl(urlString: string): Promise<boolean> {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== "https:") return false;
    
    const hostname = parsed.hostname.toLowerCase();
    const isAllowedHost = ALLOWED_HOST_PATTERNS.some((pattern) => pattern.test(hostname));
    if (!isAllowedHost) return false;

    const addresses = await dns.lookup(hostname, { all: true });
    if (!addresses || addresses.length === 0) return false;
    for (const addr of addresses) {
      if (isPrivateIp(addr.address)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function cacheCover(url?: string): Promise<string | null> {
  if (!url) return null;
  try {
    const isSafe = await isSafeCoverUrl(url);
    if (!isSafe) return null;

    const response = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      redirect: "manual",
    });

    if (response.status >= 300 && response.status < 400) {
      // Manual redirect validation could be added if needed, or reject redirects
      return null;
    }

    const type = response.headers.get("content-type")?.split(";")[0] ?? "";
    const extension = ALLOWED_TYPES.get(type);
    if (!response.ok || !extension) return null;

    if (!response.body) return null;
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > 5_000_000) {
          await reader.cancel();
          return null;
        }
        chunks.push(value);
      }
    }

    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    await mkdir(MEDIA_ROOT, { recursive: true });
    const filename = `${randomUUID()}${extension}`;
    await writeFile(path.join(MEDIA_ROOT, filename), bytes, { flag: "wx" });
    return filename;
  } catch {
    return null;
  }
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

