// Calendar helpers. A puzzle "date" is a yyyy-mm-dd string, and each date has one
// pair, the same for everyone. Like Wordle, a player gets a date's pair when it's
// that date where they are, so it flips at their own midnight: the browser stores
// its IANA time zone in a cookie (TIME_ZONE_COOKIE) and the server reads it.
// Without one (first visit), UTC is used until the browser sets it.

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
// Local time runs from UTC-12 to UTC+14 around the world.
const EARLIEST_OFFSET_MS = 12 * HOUR_MS;
const LATEST_OFFSET_MS = 14 * HOUR_MS;

export const TIME_ZONE_COOKIE = "tz";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function utcDateKey(now: Date | number = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

export function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  return utcDateKey(Date.parse(`${value}T00:00:00Z`)) === value;
}

function dayNumber(key: string): number {
  return Math.round(Date.parse(`${key}T00:00:00Z`) / DAY_MS);
}

/** An IANA time zone name this runtime knows ("America/Chicago"). */
export function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 64 || !/^[A-Za-z0-9_+\-/]+$/.test(value)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** The calendar date in a time zone. */
export function localDateKey(timeZone: string, now: Date | number = Date.now()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(now));
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** Today for a player: their local date, or UTC when the time zone is missing or unknown. */
export function todayIn(timeZone: string | null | undefined, now: Date | number = Date.now()): string {
  return isTimeZone(timeZone) ? localDateKey(timeZone, now) : utcDateKey(now);
}

/** Today on this device's clock (browser only). */
export function deviceDateKey(now: number = Date.now()): string {
  const d = new Date(now);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Time until midnight on this device's clock (browser only). */
export function msUntilNextLocalMidnight(now: number = Date.now()): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - now;
}

/** Whole days from a to b (positive when b is later). */
export function daysBetween(a: string, b: string): number {
  return dayNumber(b) - dayNumber(a);
}

export function addDays(key: string, days: number): string {
  return utcDateKey((dayNumber(key) + days) * DAY_MS);
}

/** "10/09" for the share text. */
export function shareDateLabel(key: string): string {
  return `${key.slice(5, 7)}/${key.slice(8, 10)}`;
}

/** "Oct 9" for headings. */
export function displayDate(key: string): string {
  return new Date(`${key}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** "05:12:33" */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

/**
 * Which puzzle to use for a date with no row of its own (the curated list ran
 * out): cycle through the scheduled puzzles in date order, starting over from
 * the first. Dates that have their own row never move, however long the list grows.
 */
export function wrappedIndex(firstDate: string, date: string, count: number): number {
  if (count <= 0) return -1;
  const d = daysBetween(firstDate, date);
  return ((d % count) + count) % count;
}

/**
 * Dates a player may act on: any date that is today somewhere on Earth right
 * now, plus the day before the earliest of them, so a game started just before
 * someone's midnight can still be finished and counted. Setting a device clock
 * ahead can't reach a date that hasn't started anywhere yet. No archive.
 */
export function isPlayableDate(date: string, now: number = Date.now()): boolean {
  if (!isDateKey(date)) return false;
  const earliest = addDays(utcDateKey(now - EARLIEST_OFFSET_MS), -1);
  const latest = utcDateKey(now + LATEST_OFFSET_MS);
  return date >= earliest && date <= latest;
}
