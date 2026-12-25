// [NEW YEAR] New Year window and date helpers, local time. Checklist: src/layouts/Layout.astro.
export type NewYearMode = "eve" | "day" | null;

/**
 * The New Year window runs from Dec 31 at START_HOUR until Jan 1 at END_HOUR, local time.
 * The inline script in NewYear.astro gets these through define:vars; do not copy the numbers.
 */
export const NEW_YEAR_START_HOUR = 18;
export const NEW_YEAR_END_HOUR = 18;

const SECOND = 1000;

/** Dec 31 is the countdown; Jan 1 is the greeting. Null outside the window. */
export function getNewYearMode(now: Date): NewYearMode {
  const month = now.getMonth();
  const date = now.getDate();
  const hour = now.getHours();
  if (month === 11 && date === 31 && hour >= NEW_YEAR_START_HOUR) return "eve";
  if (month === 0 && date === 1 && hour < NEW_YEAR_END_HOUR) return "day";
  return null;
}

/**
 * The window that is running now or starts next, as epoch milliseconds. Once a
 * window has ended, the next one is returned.
 */
export function getNewYearWindow(now: Date): { start: number; end: number } {
  let year = now.getFullYear();
  if (now.getTime() >= new Date(year, 0, 1, NEW_YEAR_END_HOUR).getTime()) {
    year += 1;
  }
  return {
    start: new Date(year - 1, 11, 31, NEW_YEAR_START_HOUR).getTime(),
    end: new Date(year, 0, 1, NEW_YEAR_END_HOUR).getTime(),
  };
}

/** Year being celebrated: the upcoming one on Dec 31, the current one on Jan 1. */
export function getNewYear(now: Date): number {
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
}

export function msUntilMidnight(now: Date): number {
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  return Math.max(0, midnight.getTime() - now.getTime());
}

/** 61000 → "00:01:01"; rounds up so it reaches zero exactly at midnight. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / SECOND));
  return [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}
