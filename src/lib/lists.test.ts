import { describe, expect, it } from "vitest";
import { validateListOwnership } from "./lists";

describe("list helpers", () => {
  it("validates list owner correctly", () => {
    expect(validateListOwnership("user-1", "user-1")).toBe(true);
    expect(validateListOwnership("user-1", "user-2")).toBe(false);
    expect(validateListOwnership("", "user-1")).toBe(false);
  });
});
