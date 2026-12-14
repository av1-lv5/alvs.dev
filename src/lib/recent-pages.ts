import type { SitePage } from "@utils/pageSearch";

// v2 stores `{ path, visitedAt }` entries instead of bare paths, so the
// old key is ignored and any legacy recents start expired.
export const RECENT_PAGES_KEY = "portfolio-recent-pages-v2";
/** How long a visit stays recent, sliding from its last visit. */
export const RECENT_PAGES_TTL_MS = 3 * 24 * 60 * 60 * 1000;
/** How many recents the search UIs show, current page excluded. */
const MAX_RECENT_PAGES = 5;
/** One extra slot so the current page never crowds out a displayed one. */
const STORED_LIMIT = MAX_RECENT_PAGES + 1;
/** Tolerated clock skew before a future timestamp is treated as corrupt. */
const FUTURE_SKEW_MS = 60 * 1000;

type RecentEntry = { path: string; visitedAt: number };

/** Drops a trailing slash so "/about/" → "/about". */
export function normalizePath(path: string): string {
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

function parseStoredEntries(raw: string | null): unknown[] | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

/** Valid, unexpired entries sorted newest-first and deduped by path. */
function pruneEntries(raw: unknown[], now: number): RecentEntry[] {
  const seen = new Set<string>();
  const entries: RecentEntry[] = [];

  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const { path, visitedAt } = item as Record<string, unknown>;
    if (typeof path !== "string") continue;
    if (typeof visitedAt !== "number" || !Number.isFinite(visitedAt)) continue;
    if (visitedAt > now + FUTURE_SKEW_MS) continue;
    if (visitedAt <= now - RECENT_PAGES_TTL_MS) continue;

    const key = normalizePath(path);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    entries.push({ path: key, visitedAt });
  }

  entries.sort((a, b) => b.visitedAt - a.visitedAt);
  return entries.slice(0, STORED_LIMIT);
}

function writeStoredEntries(entries: RecentEntry[]) {
  try {
    localStorage.setItem(RECENT_PAGES_KEY, JSON.stringify(entries));
  } catch {
    /* Unavailable storage only costs the write. */
  }
}

function sameEntries(raw: unknown[], entries: RecentEntry[]): boolean {
  if (raw.length !== entries.length) return false;
  return entries.every((entry, index) => {
    const item = raw[index];
    if (typeof item !== "object" || item === null) return false;
    const record = item as Record<string, unknown>;
    return record.path === entry.path && record.visitedAt === entry.visitedAt;
  });
}

/**
 * Reads stored entries, pruning anything expired, malformed, from the
 * future, or over the cap. Private mode, blocked storage and corrupt JSON
 * all mean "no recents"; search must never break over this.
 */
function readStoredEntries(now: number): RecentEntry[] {
  try {
    const raw = parseStoredEntries(localStorage.getItem(RECENT_PAGES_KEY));
    if (!raw) return [];
    const entries = pruneEntries(raw, now);
    // Write the pruned list back so stale entries don't linger in storage.
    if (!sameEntries(raw, entries)) writeStoredEntries(entries);
    return entries;
  } catch {
    return [];
  }
}

/**
 * Records a visit to `path` when it matches a known search page. Only
 * stored paths can resolve to a title later, so unknown paths never go in.
 * Revisiting refreshes the entry's timestamp.
 */
export function recordPageVisit(path: string, known: SitePage[]): void {
  const now = Date.now();
  const canonical = known.find(
    (page) => normalizePath(page.path) === normalizePath(path),
  );
  if (!canonical) return;

  const key = normalizePath(canonical.path);
  const others = readStoredEntries(now).filter(
    (entry) => normalizePath(entry.path) !== key,
  );
  writeStoredEntries(
    [{ path: key, visitedAt: now }, ...others].slice(0, STORED_LIMIT),
  );
}

/** Recent pages for display, newest first, current page excluded. */
export function readRecentPages(
  known: SitePage[],
  currentPath: string,
): SitePage[] {
  const byPath = new Map(known.map((page) => [normalizePath(page.path), page]));
  const current = normalizePath(currentPath);
  const pages: SitePage[] = [];

  for (const entry of readStoredEntries(Date.now())) {
    const key = normalizePath(entry.path);
    if (key === current) continue;
    const page = byPath.get(key);
    if (!page) continue;
    pages.push(page);
    if (pages.length === MAX_RECENT_PAGES) break;
  }

  return pages;
}

/** Records the current page once per load, for both dock and palette. */
export function trackCurrentPage(known: SitePage[]): void {
  const root = document.documentElement;
  if (root.dataset.recentTracked === "true") return;
  root.dataset.recentTracked = "true";
  recordPageVisit(window.location.pathname, known);
}
