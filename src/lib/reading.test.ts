import { describe, expect, it } from "vitest";
import { calculateAchievements, goalProgress, normalizeRating, progressPercent } from "./reading";

describe("reading calculations", () => {
  it("calculates and clamps progress", () => {
    expect(progressPercent(125, "pages", 250)).toBe(50);
    expect(progressPercent(125, "percent")).toBe(100);
    expect(() => progressPercent(-1, "pages", 100)).toThrow();
  });
  it("validates half-star integer storage", () => {
    expect(normalizeRating(9)).toBe(9);
    expect(() => normalizeRating(11)).toThrow();
    expect(() => normalizeRating(4.5)).toThrow();
  });
  it("calculates goal completion", () => {
    expect(goalProgress(8, 12)).toEqual({ completed: 8, target: 12, percentage: 67, achieved: false });
    expect(goalProgress(13, 12).achieved).toBe(true);
  });
  it("awards achievements at exact thresholds", () => {
    expect(calculateAchievements({ completedBooks: 10, reviewedBooks: 5, listsCreated: 3, goalAchieved: true })).toEqual(["first-finish", "ten-books", "critic", "curator", "goal-getter"]);
  });
});
