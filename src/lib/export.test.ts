import { describe, expect, it } from "vitest";

function formatCsvCell(value: unknown): string {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function generateCsv(items: Array<Record<string, unknown>>) {
  const headers = ["title", "authors", "isbn13", "publisher", "status", "rating", "review", "startedAt", "finishedAt"];
  const rows = items.map((item) =>
    headers.map((key) => formatCsvCell(item[key])).join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

describe("CSV export formatting", () => {
  it("formats headers and cells with proper CSV quoting and escaping", () => {
    const data = [
      {
        title: 'The "Great" Gatsby',
        authors: "F. Scott Fitzgerald",
        isbn13: "9780743273565",
        publisher: "Scribner",
        status: "read",
        rating: 5,
        review: "Classic, brilliant",
        startedAt: "2026-01-01",
        finishedAt: "2026-01-10",
      },
    ];

    const result = generateCsv(data);
    expect(result).toContain('title,authors,isbn13,publisher,status,rating,review,startedAt,finishedAt');
    expect(result).toContain('"The ""Great"" Gatsby"');
    expect(result).toContain('"9780743273565"');
  });
});
