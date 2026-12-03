// App icons for the README, as small SVG files with their own rounded corners.
//
// Why not link Google Play's image directly: GitHub gives every README <img>
// that has both width and height a grey placeholder background, and pads an
// image floated with align="left" by 20px on its right. A floated Play icon
// therefore sits next to a grey strip. These files are placed with a width
// only (no placeholder, so the padding stays clear) and carry the rounding
// themselves.

import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

const SIZE = 128;   // shown at 64 CSS px: sharp on 2x screens
const RADIUS = 28;  // about 22%, close to Google Play's own rounding

/** Play image URLs take a size/format suffix: "...=s128-rw" is 128 px WebP. */
export const playIconUrl = (icon, px = SIZE) => `${icon.replace(/=[^/]*$/, '')}=s${px}-rw`;

/** MIME type from the first bytes, or null when it isn't an image we embed. */
export function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0x89 && buf.toString('ascii', 1, 4) === 'PNG') return 'image/png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (buf.toString('ascii', 0, 4) === 'GIF8') return 'image/gif';
  return null;
}

export function iconSvg(buf, mime) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}">`,
    `<defs><clipPath id="r"><rect width="${SIZE}" height="${SIZE}" rx="${RADIUS}"/></clipPath></defs>`,
    `<image href="data:${mime};base64,${buf.toString('base64')}" width="${SIZE}" height="${SIZE}" preserveAspectRatio="xMidYMid slice" clip-path="url(#r)"/>`,
    // A hairline keeps a dark icon's edge visible on a dark page, and a light one on white.
    `<rect x="0.75" y="0.75" width="${SIZE - 1.5}" height="${SIZE - 1.5}" rx="${RADIUS - 0.75}" fill="none" stroke="#8C959F" stroke-opacity="0.3" stroke-width="1.5"/>`,
    '</svg>',
  ].join('');
}

/**
 * Keeps <dir>/<app id>.svg current for every app shown. A failed download
 * leaves the file from the last good run in place.
 * @param {{id: string, icon: string}[]} apps
 * @returns {Promise<{files: Record<string,string>, errors: string[]}>} id -> file name, for files that exist
 */
export async function syncIcons(apps, dir, { offline = false, fetchBytes } = {}) {
  mkdirSync(dir, { recursive: true });
  const files = {};
  const errors = [];
  for (const { id, icon } of apps) {
    const name = `${id}.svg`;
    const path = join(dir, name);
    if (!offline && icon && fetchBytes) {
      try {
        const buf = await fetchBytes(playIconUrl(icon));
        const mime = sniffImage(buf);
        if (!mime) throw new Error('download was not an image');
        const svg = iconSvg(buf, mime);
        if (!existsSync(path) || readFileSync(path, 'utf8') !== svg) writeFileSync(path, svg);
      } catch (err) {
        errors.push(`${id}: ${err.message}`);
      }
    }
    if (existsSync(path)) files[id] = name;
  }
  // Icons of apps that are no longer shown go too.
  if (!offline && apps.length) {
    const keep = new Set(apps.map((a) => `${a.id}.svg`));
    for (const f of readdirSync(dir)) if (f.endsWith('.svg') && !keep.has(f)) unlinkSync(join(dir, f));
  }
  return { files, errors };
}
