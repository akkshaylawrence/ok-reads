import { describe, expect, it } from "vitest";
import { isSafeCoverUrl } from "./covers";

describe("isSafeCoverUrl SSRF protection", () => {
  it("allows safe allowed cover CDN hosts", async () => {
    expect(await isSafeCoverUrl("https://covers.openlibrary.org/b/id/12345-L.jpg")).toBe(true);
    expect(await isSafeCoverUrl("https://books.google.com/books/content?id=123")).toBe(true);
  });

  it("rejects non-https URLs", async () => {
    expect(await isSafeCoverUrl("http://covers.openlibrary.org/b/id/12345-L.jpg")).toBe(false);
    expect(await isSafeCoverUrl("ftp://covers.openlibrary.org/image.png")).toBe(false);
  });

  it("rejects unlisted hostnames and internal IP/metadata hosts", async () => {
    expect(await isSafeCoverUrl("https://127.0.0.1/secret")).toBe(false);
    expect(await isSafeCoverUrl("https://169.254.169.254/latest/meta-data")).toBe(false);
    expect(await isSafeCoverUrl("https://evil-attacker-server.com/malicious.jpg")).toBe(false);
    expect(await isSafeCoverUrl("https://localhost/image.png")).toBe(false);
  });
});
