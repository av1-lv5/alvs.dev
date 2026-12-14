import { bestStorageKey, readBest, saveBest } from "./session";

/** Puzzle records are times, so best is the fastest solve per difficulty. */
const MAX_PUZZLE_TIME = 24 * 60 * 60 * 1000;

export function puzzleBestStorageKey(
  gameId: string,
  difficulty: string,
): string {
  return `${bestStorageKey(gameId)}:${difficulty}`;
}

export function readPuzzleBest(
  storage: Pick<Storage, "getItem">,
  gameId: string,
  difficulty: string,
): number {
  return readBest(storage, puzzleBestStorageKey(gameId, difficulty));
}

export function savePuzzleBest(
  storage: Pick<Storage, "setItem">,
  gameId: string,
  difficulty: string,
  time: number,
): boolean {
  return saveBest(storage, puzzleBestStorageKey(gameId, difficulty), time);
}

/** Duration with its unit — 6200 → `6.2s`, 83400 → `1m 23s`, 3600000 → `1h 00m`.
 *  The unit is not decoration: `0:06.2` reads as either 6.2 seconds or 6.2 minutes. */
export function formatPuzzleTime(ms: number): string {
  const value = Math.max(0, Math.floor(ms));
  if (value < 60_000) {
    // Floor to tenths, so 59.99s reads 59.9s and never rounds up to 1m.
    const tenths = Math.floor(value / 100) / 10;
    return `${tenths.toFixed(1)}s`;
  }
  const totalSeconds = Math.floor(value / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  return `${minutes}m ${String(totalSeconds % 60).padStart(2, "0")}s`;
}

/** Spoken form of the same duration — 83400 → "1 minute 23 seconds". */
export function describePuzzleTime(ms: number): string {
  const value = Math.max(0, Math.floor(ms));
  if (value < 60_000)
    return `${(Math.floor(value / 100) / 10).toFixed(1)} seconds`;
  const totalSeconds = Math.floor(value / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const parts: string[] = [];
  if (hours) parts.push(`${hours} ${hours === 1 ? "hour" : "hours"}`);
  if (minutes) parts.push(`${minutes} ${minutes === 1 ? "minute" : "minutes"}`);
  if (seconds) parts.push(`${seconds} ${seconds === 1 ? "second" : "seconds"}`);
  return parts.join(" ");
}

/**
 * A puzzle left mid-play. The board belongs to the game: its adapter validates
 * it with the pure rules, not `readPuzzleRun`.
 */
export interface SavedPuzzleRun {
  v: 1;
  difficulty: string;
  elapsed: number;
  board: unknown;
}

export function puzzleRunStorageKey(gameId: string): string {
  return `avi:games:v1:puzzle:${gameId}`;
}

export function readPuzzleRun(
  storage: Pick<Storage, "getItem">,
  key: string,
): SavedPuzzleRun | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const { v, difficulty, elapsed, board } = value as Record<string, unknown>;
    if (
      v !== 1 ||
      typeof difficulty !== "string" ||
      difficulty.length < 1 ||
      difficulty.length > 24 ||
      typeof elapsed !== "number" ||
      !Number.isSafeInteger(elapsed) ||
      elapsed < 0 ||
      elapsed > MAX_PUZZLE_TIME ||
      !board ||
      typeof board !== "object"
    ) {
      return null;
    }
    return { v, difficulty, elapsed, board };
  } catch {
    return null;
  }
}

export function savePuzzleRun(
  storage: Pick<Storage, "setItem">,
  key: string,
  run: Omit<SavedPuzzleRun, "v">,
): boolean {
  try {
    storage.setItem(key, JSON.stringify({ v: 1, ...run }));
    return true;
  } catch {
    return false;
  }
}

export function clearPuzzleRun(
  storage: Pick<Storage, "removeItem">,
  key: string,
): void {
  try {
    storage.removeItem(key);
  } catch {
    /* A stale record is validated again on the next read. */
  }
}
