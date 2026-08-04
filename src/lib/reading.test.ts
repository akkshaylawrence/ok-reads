import { describe, expect, it } from "vitest";
import { calculateAchievements, computeReadingDates, goalProgress, normalizeRating, progressPercent } from "./reading";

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

  describe("computeReadingDates", () => {
    const today = "2026-08-04";

    it("preserves existing startedAt date when updating a reading book without specifying a new date", () => {
      const dates = computeReadingDates("reading", { reqStartedAt: null, reqFinishedAt: null }, { startedAt: "2026-01-01", finishedAt: null }, today);
      expect(dates.startedAt).toBe("2026-01-01");
    });

    it("sets startedAt to today when transitioning to reading for the first time", () => {
      const dates = computeReadingDates("reading", { reqStartedAt: null, reqFinishedAt: null }, { startedAt: null, finishedAt: null }, today);
      expect(dates.startedAt).toBe(today);
    });

    it("uses explicitly provided startedAt date", () => {
      const dates = computeReadingDates("reading", { reqStartedAt: "2026-07-15", reqFinishedAt: null }, { startedAt: "2026-01-01", finishedAt: null }, today);
      expect(dates.startedAt).toBe("2026-07-15");
    });

    it("preserves existing finishedAt date when updating a read book", () => {
      const dates = computeReadingDates("read", { reqStartedAt: null, reqFinishedAt: null }, { startedAt: "2026-01-01", finishedAt: "2026-02-15" }, today);
      expect(dates.finishedAt).toBe("2026-02-15");
      expect(dates.startedAt).toBe("2026-01-01");
    });

    it("sets finishedAt to today when transitioning to read for the first time", () => {
      const dates = computeReadingDates("read", { reqStartedAt: null, reqFinishedAt: null }, { startedAt: "2026-01-01", finishedAt: null }, today);
      expect(dates.finishedAt).toBe(today);
      expect(dates.startedAt).toBe("2026-01-01");
    });
    it("allows explicitly clearing startedAt and finishedAt dates when empty string is provided", () => {
      const dates = computeReadingDates("want_to_read", { reqStartedAt: "", reqFinishedAt: "" }, { startedAt: "2026-01-01", finishedAt: "2026-02-01" }, today);
      expect(dates.startedAt).toBeNull();
      expect(dates.finishedAt).toBeNull();
    });

    it("throws error when startedAt is after finishedAt", () => {
      expect(() => computeReadingDates("read", { reqStartedAt: "2026-08-10", reqFinishedAt: "2026-08-01" }, {}, today)).toThrow("Start date cannot be after finish date.");
    });

    it("throws error when invalid date format is provided", () => {
      expect(() => computeReadingDates("reading", { reqStartedAt: "invalid-date" }, {}, today)).toThrow("Invalid start date format. Expected YYYY-MM-DD.");
    });
  });
});

