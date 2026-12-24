// [WINTER SEASON] Dec 1 – Jan 1 date window helpers for seasonal snow.
// Comment out with the rest of the decor off-season. Checklist:
// src/layouts/Layout.astro.
/** Winter decorations run Dec 1 through Jan 1, local time. */
export function isWinterSeason(now: Date = new Date()): boolean {
  const month = now.getMonth();
  return month === 11 || (month === 0 && now.getDate() === 1);
}

/** Milliseconds until the next Dec 1 or Jan 2, whichever comes first. */
export function msUntilSeasonChange(now: Date = new Date()): number {
  const year = now.getFullYear();
  const next = isWinterSeason(now)
    ? now.getMonth() === 11
      ? new Date(year + 1, 0, 2)
      : new Date(year, 0, 2)
    : new Date(year, 11, 1);
  return Math.max(0, next.getTime() - now.getTime());
}
