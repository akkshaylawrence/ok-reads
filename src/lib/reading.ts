export function normalizeRating(value: number | null | undefined): number | null {
  if (value == null) return null;
  if (!Number.isInteger(value) || value < 1 || value > 10) throw new Error("Rating must be a half-star value between 0.5 and 5 stars.");
  return value;
}

export function progressPercent(value: number, unit: "pages" | "percent", pageCount?: number | null): number {
  if (!Number.isFinite(value) || value < 0) throw new Error("Progress cannot be negative.");
  if (unit === "percent") return Math.min(100, Math.round(value));
  if (!pageCount || pageCount <= 0) return 0;
  return Math.min(100, Math.round((value / pageCount) * 100));
}

export function goalProgress(completedBooks: number, targetBooks: number) {
  if (!Number.isInteger(targetBooks) || targetBooks <= 0) throw new Error("Goal target must be positive.");
  const completed = Math.max(0, completedBooks);
  return { completed, target: targetBooks, percentage: Math.min(100, Math.round((completed / targetBooks) * 100)), achieved: completed >= targetBooks };
}

export type AchievementFacts = { completedBooks: number; reviewedBooks: number; listsCreated: number; goalAchieved: boolean };

export function calculateAchievements(facts: AchievementFacts): string[] {
  const awards: string[] = [];
  if (facts.completedBooks >= 1) awards.push("first-finish");
  if (facts.completedBooks >= 10) awards.push("ten-books");
  if (facts.reviewedBooks >= 5) awards.push("critic");
  if (facts.listsCreated >= 3) awards.push("curator");
  if (facts.goalAchieved) awards.push("goal-getter");
  return awards;
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function computeReadingDates(
  status: string,
  requested: { reqStartedAt?: string | null; reqFinishedAt?: string | null },
  existing: { startedAt?: string | null; finishedAt?: string | null },
  today = new Date().toISOString().slice(0, 10)
): { startedAt: string | null; finishedAt: string | null } {
  let startedAt: string | null;
  if (requested.reqStartedAt == null) {
    startedAt = existing.startedAt ?? null;
  } else if (!requested.reqStartedAt.trim()) {
    startedAt = null;
  } else {
    const trimmed = requested.reqStartedAt.trim();
    if (!DATE_REGEX.test(trimmed)) throw new Error("Invalid start date format. Expected YYYY-MM-DD.");
    startedAt = trimmed;
  }

  let finishedAt: string | null;
  if (requested.reqFinishedAt == null) {
    finishedAt = existing.finishedAt ?? null;
  } else if (!requested.reqFinishedAt.trim()) {
    finishedAt = null;
  } else {
    const trimmed = requested.reqFinishedAt.trim();
    if (!DATE_REGEX.test(trimmed)) throw new Error("Invalid finish date format. Expected YYYY-MM-DD.");
    finishedAt = trimmed;
  }

  if (status === "reading") {
    if (!startedAt) startedAt = today;
  } else if (status === "read") {
    if (!startedAt) startedAt = existing.startedAt ?? today;
    if (!finishedAt) finishedAt = today;
  }

  if (startedAt && finishedAt && startedAt > finishedAt) {
    throw new Error("Start date cannot be after finish date.");
  }

  return { startedAt, finishedAt };
}

