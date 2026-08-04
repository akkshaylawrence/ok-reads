import { describe, expect, it } from "vitest";
import { validateBookOwnership } from "./library";

describe("library helpers", () => {
  it("validates user book ownership correctly", () => {
    expect(validateBookOwnership("user-1", "user-1")).toBe(true);
    expect(validateBookOwnership("user-1", "user-2")).toBe(false);
    expect(validateBookOwnership("", "user-1")).toBe(false);
  });
});
