// Date helpers. Everything is a calendar day in the profile's own time zone,
// so "today" means the same thing on a GitHub runner (UTC) as it does in Mumbai.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Today's date (YYYY-MM-DD) in `timeZone`. */
export function todayIn(timeZone, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const get = (t) => parts.find((p) => p.type === t).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/**
 * Normalises "2025-08", "2025-08-14", a Date or an epoch (ms) to "YYYY-MM-DD".
 * Partial dates resolve to the first of the month. Returns null for empty input.
 */
export function toDay(value) {
  if (value === undefined || value === null || value === '') return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'number') return new Date(value).toISOString().slice(0, 10);
  const s = String(value).trim();
  if (/^\d{4}-\d{2}$/.test(s)) return `${s}-01`;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) throw new Error(`Not a date: "${value}"`);
  return d.toISOString().slice(0, 10);
}

/** True when the original value carried a day, not just a month. */
export function hasDay(value) {
  return /^\d{4}-\d{2}-\d{2}/.test(String(value ?? ''));
}

/** "Aug 2025" */
export function monthYear(day) {
  const [y, m] = toDay(day).split('-');
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** "2 Dec 2026" */
export function longDay(day) {
  const [y, m, d] = toDay(day).split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

/** "Dec 2" in the current year, "Dec 2, 2025" otherwise. */
export function shortDay(day, today) {
  const [y, m, d] = toDay(day).split('-');
  const base = `${MONTHS[Number(m) - 1]} ${Number(d)}`;
  return today && today.slice(0, 4) === y ? base : `${base}, ${y}`;
}

/** Whole days from a to b (b - a). */
export function daysBetween(a, b) {
  return Math.round((Date.parse(toDay(b)) - Date.parse(toDay(a))) / 86_400_000);
}

/** Whole months from a to b, counting partial months as whole. */
export function monthsBetween(a, b) {
  const [ay, am] = toDay(a).split('-').map(Number);
  const [by, bm] = toDay(b).split('-').map(Number);
  return (by - ay) * 12 + (bm - am) + 1;
}
