/** Calendar days in the device's time zone, as `YYYY-MM-DD` strings. */

export function localDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Parses a `YYYY-MM-DD` day to local midnight. */
export function dayToDate(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year!, month! - 1, date!);
}

/** Whole calendar days from `a` to `b` (negative if `b` is earlier). */
export function daysBetween(a: string, b: string): number {
  // Rounding absorbs the hour gained or lost when daylight saving time changes.
  return Math.round((dayToDate(b).getTime() - dayToDate(a).getTime()) / 86_400_000);
}

/** The day `count` calendar days after `day` (before, if negative). */
export function addDays(day: string, count: number): string {
  const date = dayToDate(day);
  date.setDate(date.getDate() + count);
  return localDay(date);
}
