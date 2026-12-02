// Small text helpers shared by the renderers.

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** 3 -> "three"; numbers past twelve stay as digits. */
export function numberWords(n) {
  return Number.isInteger(n) && n >= 0 && n < WORDS.length ? WORDS[n] : String(n);
}

/** 1856 -> "1,856" */
export function formatInt(n) {
  return Number(n).toLocaleString('en-US');
}

/**
 * Google Play install strings to a compact form: "500,000+" -> "500K+",
 * "1,000+" -> "1K+", "10,000,000+" -> "10M+". Falls back to the input.
 */
export function compactInstalls(installs, minInstalls) {
  let n = Number(minInstalls);
  if (!Number.isFinite(n) || n <= 0) {
    const m = String(installs ?? '').replace(/[,+\s]/g, '');
    n = Number(m);
  }
  if (!Number.isFinite(n) || n <= 0) return installs ? String(installs) : '';
  const fmt = (v, s) => `${Number.isInteger(v) ? v : v.toFixed(1).replace(/\.0$/, '')}${s}+`;
  if (n >= 1e9) return fmt(n / 1e9, 'B');
  if (n >= 1e6) return fmt(n / 1e6, 'M');
  if (n >= 1e3) return fmt(n / 1e3, 'K');
  return `${n}+`;
}

/** Numeric install floor from either field. */
export function installFloor(installs, minInstalls) {
  const n = Number(minInstalls);
  if (Number.isFinite(n) && n > 0) return n;
  const m = Number(String(installs ?? '').replace(/[,+\s]/g, ''));
  return Number.isFinite(m) ? m : 0;
}

/** Escapes text for a Markdown table cell or inline run. */
export function md(text) {
  return String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .trim();
}

/** Escapes text for HTML attributes and nodes (also used inside SVG). */
export function html(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** [label](url) — or just the label when there is no url. */
export function link(label, url) {
  return url ? `[${md(label)}](${url})` : md(label);
}

/** Joins non-empty parts with a middle dot. */
export function dots(parts, sep = ' · ') {
  return parts.filter((p) => p !== undefined && p !== null && String(p).trim() !== '').join(sep);
}

/** Collapses YAML folded whitespace into single spaces. */
export function squash(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

/** Removes Markdown emphasis so text can go into JSON or plain-text files. */
export function plain(text) {
  return squash(text).replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1').replace(/`(.+?)`/g, '$1');
}

/** Medium RSS links carry tracking query strings; keep the canonical URL. */
export function cleanUrl(url) {
  try {
    const u = new URL(url);
    u.search = '';
    u.hash = '';
    return u.toString();
  } catch {
    return url;
  }
}
