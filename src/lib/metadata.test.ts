import { describe, expect, it } from "vitest";
import { lookupBookMetadata, normalizeDate, normalizeGoogleBooks, normalizeOpenLibrary } from "./metadata";

describe("metadata normalization", () => {
  it("normalizes Open Library and limits noisy subjects", () => {
    const result = normalizeOpenLibrary({ key: "/works/OL1W", title: "Dune", author_name: ["Frank Herbert"], isbn: ["9780441172719"], subject: Array.from({ length: 12 }, (_, i) => `Subject ${i}`), cover_i: 42 }, "9780441172719");
    expect(result).toMatchObject({ title: "Dune", authors: ["Frank Herbert"], source: "open-library", isbn13: "9780441172719" });
    expect(result?.genres).toHaveLength(8);
  });
  it("normalizes partial Google Books data and upgrades cover URLs", () => {
    const result = normalizeGoogleBooks({ id: "abc", volumeInfo: { title: "Kindred", authors: ["Octavia E. Butler"], publishedDate: "1979", imageLinks: { thumbnail: "http://example.com/cover.jpg" } } }, "9780807083697");
    expect(result).toMatchObject({ title: "Kindred", publishedDate: "1979-01-01", coverUrl: "https://example.com/cover.jpg", source: "google-books" });
  });
  it("rejects malformed provider records", () => {
    expect(normalizeOpenLibrary({ author_name: ["Nobody"] }, "9780807083697")).toBeNull();
    expect(normalizeGoogleBooks({ id: "bad" }, "9780807083697")).toBeNull();
  });
  it("normalizes various date formats correctly with normalizeDate", () => {
    expect(normalizeDate("1998")).toBe("1998-01-01");
    expect(normalizeDate("1998-05")).toBe("1998-05-01");
    expect(normalizeDate("1998-05-12")).toBe("1998-05-12");
    expect(normalizeDate("invalid")).toBeUndefined();
    expect(normalizeDate("")).toBeUndefined();
  });
  it("throws error for invalid ISBN input", async () => {
    await expect(lookupBookMetadata("invalid-isbn")).rejects.toThrow("Enter a valid ISBN-10 or ISBN-13.");
  });
});


