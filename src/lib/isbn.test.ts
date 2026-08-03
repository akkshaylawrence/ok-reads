import { describe, expect, it } from "vitest";
import { cleanIsbn, isbn10To13, isValidIsbn10, isValidIsbn13, validateIsbn } from "./isbn";

describe("ISBN validation", () => {
  it("accepts valid ISBN-10 values including X", () => {
    expect(isValidIsbn10("0-8044-2957-X")).toBe(true);
    expect(isValidIsbn10("0306406152")).toBe(true);
  });
  it("accepts valid ISBN-13 and rejects bad checksums", () => {
    expect(isValidIsbn13("978-0-306-40615-7")).toBe(true);
    expect(validateIsbn("9780306406158").valid).toBe(false);
  });
  it("normalizes and converts ISBN-10", () => {
    expect(cleanIsbn(" 0-306-40615-2 ")).toBe("0306406152");
    expect(isbn10To13("0306406152")).toBe("9780306406157");
  });
});
