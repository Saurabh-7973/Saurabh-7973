#!/usr/bin/env node
// Social preview cards (1280×640) for the featured repositories, in the same
// visual language as the profile banner. Upload each PNG in the repo's
// Settings → General → Social preview. Run: npm run social

import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './config.mjs';
import { Typesetter, round } from './lib/typesetter.mjs';
import { fontFiles, THEMES } from './render/banner.mjs';
import { squash } from './lib/text.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const W = 1280;
const H = 640;
const PAD = 80;

/** Greedy word wrap using real glyph widths. */
function wrap(ts, font, text, size, maxW, maxLines) {
  const words = squash(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ts.measure(font, next, size) <= maxW) line = next;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (ts.measure(font, `${last}…`, size) > maxW) last = last.replace(/\s*\S+$/, '');
    kept[maxLines - 1] = `${last}…`;
    return kept;
  }
  return lines;
}

export function card({ title, line, stack, slug, owner, name, theme = 'dark' }) {
  const T = THEMES[theme];
  const ts = new Typesetter(fontFiles(join(ROOT, 'assets/fonts')));
  const parts = [];
  parts.push(ts.text({ font: 'mono', text: `${owner}/${slug}`.toUpperCase(), x: PAD, y: 128, size: 22, tracking: 0.12, fill: T.text3 }).svg);
  const tSize = ts.fit('display', title, 104, W - PAD * 2, -0.02);
  parts.push(ts.text({ font: 'display', text: title, x: PAD - 4, y: 260, size: tSize, tracking: -0.02, fill: T.text1 }).svg);
  const lines = wrap(ts, 'displayMedium', line, 38, W - PAD * 2, 3);
  lines.forEach((l, i) => parts.push(ts.text({ font: 'displayMedium', text: l, x: PAD - 1, y: 338 + i * 52, size: 38, tracking: -0.005, fill: T.text2 }).svg));
  // stack chips
  let cx = PAD;
  const cy = H - 112;
  for (const s of stack.slice(0, 5)) {
    const w = ts.measure('mono', s, 22) + 36;
    if (cx + w > W - PAD - 300) break;
    parts.push(`<rect x="${round(cx)}" y="${cy}" width="${round(w)}" height="48" rx="24" fill="${T.surface}" stroke="${T.lineHi}"/>`);
    parts.push(ts.text({ font: 'mono', text: s, x: cx + 18, y: cy + 32, size: 22, fill: T.text2 }).svg);
    cx += w + 12;
  }
  parts.push(ts.text({ font: 'medium', text: name, x: W - PAD, y: cy + 32, size: 26, fill: T.text1, anchor: 'end' }).svg);
  parts.push(`<rect x="0" y="${H - 8}" width="${W}" height="8" fill="${T.accent}"/>`);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
    '<defs>',
    `<pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.2" fill="${T.dot}" opacity="${T.dotOpacity}"/></pattern>`,
    '<radialGradient id="fade" cx="85%" cy="10%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>',
    '<mask id="m"><rect width="100%" height="100%" fill="url(#fade)"/></mask>',
    `<radialGradient id="glow" cx="88%" cy="12%" r="55%"><stop offset="0" stop-color="${T.accent}" stop-opacity="${T.glow}"/><stop offset="1" stop-color="${T.accent}" stop-opacity="0"/></radialGradient>`,
    ts.glyphDefs(),
    '</defs>',
    `<rect width="${W}" height="${H}" fill="${T.page}"/>`,
    `<rect width="${W}" height="${H}" fill="url(#glow)"/>`,
    `<rect width="${W}" height="${H}" fill="url(#dots)" mask="url(#m)"/>`,
    ...parts,
    '</svg>',
  ].join('');
}

async function main() {
  const { default: sharp } = await import('sharp');
  const cfg = loadConfig(join(ROOT, 'profile.yml'));
  const owner = cfg.person.github;
  const items = [
    ...cfg.repos.map((r) => ({ slug: r.name, title: r.title ?? r.name, line: r.card ?? r.why, stack: r.stack ?? [] })),
    ...Object.entries(cfg.pubdev?.packages ?? {}).map(([name, p]) => ({
      slug: name, title: name, line: p.title ?? '', stack: ['Flutter', 'Dart', 'Supabase', 'pub.dev'],
    })),
  ];
  const out = join(ROOT, 'assets/social');
  mkdirSync(out, { recursive: true });
  for (const it of items) {
    const svg = card({ ...it, owner, name: cfg.person.name });
    await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(join(out, `${it.slug}.png`));
    console.log(`assets/social/${it.slug}.png`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => { console.error(err.message); process.exit(1); });
}
