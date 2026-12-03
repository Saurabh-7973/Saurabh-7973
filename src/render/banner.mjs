// The banner: name, headline, a live contributions chart drawn like a price
// chart, and three live numbers. One SVG per colour scheme; all text is
// outlined, so it renders identically everywhere and needs no fonts.

import { Typesetter, round } from '../lib/typesetter.mjs';
import { html } from '../lib/text.mjs';
import { longDay } from '../lib/dates.mjs';

export const THEMES = {
  dark: {
    page: '#000000', surface: '#0E0E0F', line: '#1F1F1F', lineHi: '#2B2B2B',
    text1: '#FFFFFF', text2: '#B4B4B4', text3: '#8B8B8B',
    accent: '#2F59ED', accentText: '#5F80F2', live: '#22C55E',
    dot: '#FFFFFF', dotOpacity: 0.09, glow: 0.22, areaTop: 0.34,
  },
  light: {
    page: '#FFFFFF', surface: '#F7F7F8', line: '#E4E4E7', lineHi: '#D4D4D8',
    text1: '#09090B', text2: '#52525B', text3: '#71717A',
    accent: '#2F59ED', accentText: '#2F59ED', live: '#16A34A',
    dot: '#09090B', dotOpacity: 0.07, glow: 0.10, areaTop: 0.20,
  },
};

export function fontFiles(dir) {
  return {
    display: `${dir}/InterDisplay-SemiBold.ttf`,
    displayMedium: `${dir}/InterDisplay-Medium.ttf`,
    medium: `${dir}/Inter-Medium.ttf`,
    regular: `${dir}/Inter-Regular.ttf`,
    mono: `${dir}/JetBrainsMono-Medium.ttf`,
  };
}

/** Alt text that says what the picture says. */
export function bannerAlt(model) {
  const p = model.person;
  const tiles = model.tiles.map((t) => `${t.value} ${t.label} (${t.sub})`).join('; ');
  const c = model.contributions ? ` ${model.contributions.total.toLocaleString('en-US')} GitHub contributions in the last 12 months.` : '';
  return `${p.name} — ${p.headline} ${p.stack_line.replace(/ · /g, ', ')}. ${tiles}.${c}`;
}

/**
 * @param {'dark'|'light'|'auto'} themeName  'auto' draws both and lets the
 *   viewer's colour scheme pick (used for phones, see readme.mjs)
 * @param {'wide'|'tall'} layout  wide for desktop, tall for phones
 */
export function renderBanner(model, themeName, fontsDir, layout = 'wide') {
  const ts = new Typesetter(fontFiles(fontsDir));
  const p = model.person;
  const themes = themeName === 'auto' ? ['light', 'dark'] : [themeName];
  // Shared glyphs, one copy of the artwork per theme with its own ids.
  const layers = themes.map((name) => ({ name, ...paint(model, THEMES[name], ts, layout, themes.length > 1 ? `${name[0]}-` : '') }));
  const { W, H } = layers[0];
  const title = html(`${p.name} — ${p.headline}`);
  const desc = html(bannerAlt(model));
  const schemeCss = layers.length > 1
    ? '.d{display:none}@media (prefers-color-scheme: dark){.d{display:inline}.l{display:none}}'
    : '';
  const body = layers.length > 1
    ? layers.map((l) => `<g class="${l.name[0]}">${l.body}</g>`).join('')
    : layers[0].body;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="title desc">`,
    `<title id="title">${title}</title><desc id="desc">${desc}</desc>`,
    '<style>.draw{stroke-dasharray:1;animation:draw 1.9s cubic-bezier(.2,.7,.2,1) .25s both}'
      + '.fade{animation:fade .9s ease-out 1.5s both}'
      + '@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}'
      + '@keyframes fade{from{opacity:0}to{opacity:1}}'
      + `@media (prefers-reduced-motion: reduce){.pulse{display:none}.draw,.fade{animation:none}}${schemeCss}</style>`,
    '<defs>',
    ...layers.map((l) => l.defs),
    ts.glyphDefs(),
    '</defs>',
    body,
    '</svg>',
  ].join('');
}

// One theme's artwork. Ids carry `idp` so two themes can share one file.
function paint(model, T, ts, layout, idp) {
  const p = model.person;
  const parts = [];
  const tall = layout === 'tall';
  const W = tall ? 800 : 1200;
  const PAD = 56;
  const contentW = W - PAD * 2;

  // ── top row ────────────────────────────────────────────────────────────────
  const kicker = `${p.github} · ${p.city ?? p.location} · IST`.toUpperCase();
  const liveLabel = `LIVE · ${longDay(model.today).toUpperCase()}`;
  const kSize = tall ? 19 : 13;
  parts.push(ts.text({ font: 'mono', text: kicker, x: PAD, y: tall ? 84 : 76, size: kSize, tracking: 0.14, fill: T.text3 }).svg);
  const live = tall
    ? ts.text({ font: 'mono', text: liveLabel, x: PAD + 22, y: 122, size: kSize - 1, tracking: 0.12, fill: T.text3 })
    : ts.text({ font: 'mono', text: liveLabel, x: W - PAD, y: 76, size: kSize, tracking: 0.12, fill: T.text3, anchor: 'end' });
  parts.push(live.svg);
  const dotX = round(tall ? PAD + 6 : live.x - 16);
  const dotY = tall ? 116 : 71.5;
  const r0 = tall ? 6 : 4;
  parts.push(
    `<circle class="pulse" cx="${dotX}" cy="${dotY}" r="${r0}" fill="${T.live}" opacity="0.5">`
      + `<animate attributeName="r" values="${r0};${r0 * 2.75};${r0}" dur="2.4s" repeatCount="indefinite"/>`
      + '<animate attributeName="opacity" values="0.5;0;0.5" dur="2.4s" repeatCount="indefinite"/></circle>',
    `<circle cx="${dotX}" cy="${dotY}" r="${r0}" fill="${T.live}"/>`,
  );

  // ── identity ───────────────────────────────────────────────────────────────
  const leftMax = tall ? contentW : 660;
  const nameY = tall ? 232 : 170;
  const nameSize = ts.fit('display', p.name, tall ? 86 : 70, leftMax, -0.01);
  parts.push(ts.text({ font: 'display', text: p.name, x: PAD - 2, y: nameY, size: nameSize, tracking: -0.01, fill: T.text1 }).svg);

  const accent = p.headline_accent && p.headline.endsWith(p.headline_accent) ? p.headline_accent : '';
  const lead = accent ? p.headline.slice(0, p.headline.length - accent.length) : p.headline;
  let y = nameY;
  if (tall) {
    const hl = 52;
    const l1 = ts.fit('displayMedium', lead.trim(), hl, leftMax, -0.005);
    parts.push(ts.text({ font: 'displayMedium', text: lead.trim(), x: PAD - 1, y: y + 74, size: l1, tracking: -0.005, fill: T.text2 }).svg);
    if (accent) parts.push(ts.text({ font: 'displayMedium', text: accent, x: PAD - 1, y: y + 136, size: l1, tracking: -0.005, fill: T.accentText }).svg);
    y += accent ? 136 : 74;
    const st = ts.fit('mono', p.stack_line, 23, leftMax);
    parts.push(ts.text({ font: 'mono', text: p.stack_line, x: PAD, y: y + 58, size: st, fill: T.text3 }).svg);
    y += 58;
  } else {
    const hlSize = ts.fit('displayMedium', p.headline, 38, leftMax, -0.005);
    const leadRun = ts.text({ font: 'displayMedium', text: lead, x: PAD - 1, y: 226, size: hlSize, tracking: -0.005, fill: T.text2 });
    parts.push(leadRun.svg);
    if (accent) {
      parts.push(ts.text({ font: 'displayMedium', text: accent, x: PAD - 1 + leadRun.width, y: 226, size: hlSize, tracking: -0.005, fill: T.accentText }).svg);
    }
    parts.push(ts.text({ font: 'mono', text: p.stack_line, x: PAD, y: 270, size: 16, fill: T.text3 }).svg);
  }

  // ── chart card ─────────────────────────────────────────────────────────────
  const card = tall
    ? { x: PAD, y: y + 46, w: contentW, h: 268 }
    : { x: 760, y: 104, w: W - PAD - 760, h: 196 };
  const cs = tall ? 1.36 : 1; // type scale inside the card
  parts.push(`<rect x="${card.x}" y="${card.y}" width="${card.w}" height="${card.h}" rx="${tall ? 20 : 16}" fill="${T.surface}" stroke="${T.line}"/>`);
  const cx = card.x + 24 * cs;
  const label = model.contributions?.windowLabel ?? '12 MONTHS';
  parts.push(ts.text({ font: 'mono', text: 'CONTRIBUTIONS', x: cx, y: card.y + 36 * cs, size: 12 * cs, tracking: 0.14, fill: T.text3 }).svg);
  parts.push(ts.text({ font: 'mono', text: label, x: card.x + card.w - 24 * cs, y: card.y + 36 * cs, size: 12 * cs, tracking: 0.14, fill: T.text3, anchor: 'end' }).svg);
  if (model.contributions) {
    const c = model.contributions;
    parts.push(ts.text({ font: 'display', text: c.total.toLocaleString('en-US'), x: cx - 1, y: card.y + 86 * cs, size: 44 * cs, tracking: -0.01, fill: T.text1 }).svg);
    const chartTop = card.y + 108 * cs;
    parts.push(chart(c.cumulative, { x: cx, y: chartTop, w: card.w - 48 * cs, h: card.y + card.h - 24 * cs - chartTop }, T, idp));
  } else {
    parts.push(ts.text({ font: 'medium', text: 'Live data unavailable today', x: cx, y: card.y + 90 * cs, size: 16 * cs, fill: T.text3 }).svg);
  }

  // ── tiles ──────────────────────────────────────────────────────────────────
  const tiles = model.tiles.slice(0, 3);
  let H;
  if (tall) {
    let ty = card.y + card.h + 40;
    tiles.forEach((t, i) => {
      parts.push(`<line x1="${PAD}" y1="${ty}" x2="${W - PAD}" y2="${ty}" stroke="${T.line}"/>`);
      parts.push(ts.text({ font: 'display', text: t.value, x: PAD - 1, y: ty + 72, size: ts.fit('display', t.value, 56, 220, -0.015), tracking: -0.015, fill: T.text1 }).svg);
      const lx = PAD + 252;
      const lw = W - PAD - lx;
      parts.push(ts.text({ font: 'medium', text: t.label, x: lx, y: ty + 46, size: ts.fit('medium', t.label, 24, lw), fill: T.text2 }).svg);
      parts.push(ts.text({ font: 'regular', text: t.sub, x: lx, y: ty + 80, size: ts.fit('regular', t.sub, 20, lw), fill: T.text3 }).svg);
      ty += 112;
      if (i === tiles.length - 1) H = ty + 24;
    });
    if (!tiles.length) H = card.y + card.h + 56;
  } else {
    H = 520;
    const divY = 340;
    parts.push(`<line x1="${PAD}" y1="${divY}" x2="${W - PAD}" y2="${divY}" stroke="${T.line}"/>`);
    const colW = contentW / Math.max(tiles.length, 1);
    tiles.forEach((t, i) => {
      const x0 = PAD + i * colW;
      const tx = i === 0 ? x0 : x0 + 32;
      const maxW = colW - (i === 0 ? 24 : 48);
      if (i > 0) parts.push(`<line x1="${round(x0)}" y1="${divY + 32}" x2="${round(x0)}" y2="${H - 56}" stroke="${T.line}"/>`);
      parts.push(ts.text({ font: 'display', text: t.value, x: tx - 1, y: divY + 72, size: 46, tracking: -0.015, fill: T.text1 }).svg);
      parts.push(ts.text({ font: 'medium', text: t.label, x: tx, y: divY + 104, size: ts.fit('medium', t.label, 17, maxW), fill: T.text2 }).svg);
      parts.push(ts.text({ font: 'regular', text: t.sub, x: tx, y: divY + 130, size: ts.fit('regular', t.sub, 14.5, maxW), fill: T.text3 }).svg);
    });
  }

  // ── frame ──────────────────────────────────────────────────────────────────
  const R = tall ? 28 : 24;
  const id = (name) => `${idp}${name}`;
  const defs = [
    `<pattern id="${id('dots')}" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.1" fill="${T.dot}" opacity="${T.dotOpacity}"/></pattern>`,
    `<radialGradient id="${id('fade')}" cx="${tall ? '70%' : '78%'}" cy="18%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`,
    `<mask id="${id('fadeMask')}"><rect width="100%" height="100%" fill="url(#${id('fade')})"/></mask>`,
    `<radialGradient id="${id('glow')}" cx="${tall ? '60%' : '80%'}" cy="${tall ? '48%' : '34%'}" r="${tall ? '55%' : '42%'}"><stop offset="0" stop-color="${T.accent}" stop-opacity="${T.glow}"/><stop offset="1" stop-color="${T.accent}" stop-opacity="0"/></radialGradient>`,
    `<linearGradient id="${id('area')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.accent}" stop-opacity="${T.areaTop}"/><stop offset="1" stop-color="${T.accent}" stop-opacity="0"/></linearGradient>`,
    `<clipPath id="${id('card')}"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${R}"/></clipPath>`,
  ].join('');
  const body = [
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="${R + 0.5}" fill="${T.page}" stroke="${T.line}"/>`,
    `<g clip-path="url(#${id('card')})">`,
    `<rect width="${W}" height="${H}" fill="url(#${id('glow')})"/>`,
    `<rect width="${W}" height="${H}" fill="url(#${id('dots')})" mask="url(#${id('fadeMask')})"/>`,
    '</g>',
    ...parts,
  ].join('');
  return { W, H, defs, body };
}

// Cumulative series -> smooth, monotone line with a soft area fill.
function chart(series, box, T, idp = '') {
  if (!series.length) return '';
  const weekly = [];
  for (let i = 0; i < series.length; i += 7) weekly.push(series[i][1]);
  if ((series.length - 1) % 7 !== 0) weekly.push(series[series.length - 1][1]);
  const max = Math.max(1, weekly[weekly.length - 1]);
  const pts = weekly.map((v, i) => [box.x + (i / Math.max(1, weekly.length - 1)) * box.w, box.y + box.h - (v / max) * box.h]);
  const line = monotonePath(pts);
  const area = `${line}L${round(box.x + box.w)} ${round(box.y + box.h)}L${round(box.x)} ${round(box.y + box.h)}Z`;
  const [ex, ey] = pts[pts.length - 1];
  const grid = [0, 0.5, 1].map((f) => {
    const y = round(box.y + box.h * f);
    return `<line x1="${box.x}" y1="${y}" x2="${round(box.x + box.w)}" y2="${y}" stroke="${T.line}" stroke-dasharray="2 4"/>`;
  }).join('');
  return [
    grid,
    `<path class="fade" d="${area}" fill="url(#${idp}area)"/>`,
    `<path class="draw" pathLength="1" d="${line}" fill="none" stroke="${T.accent}" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>`,
    `<g class="fade"><circle cx="${round(ex)}" cy="${round(ey)}" r="8" fill="${T.accent}" opacity="0.18"/>`,
    `<circle cx="${round(ex)}" cy="${round(ey)}" r="3.5" fill="${T.accent}" stroke="${T.page}" stroke-width="1.5"/></g>`,
  ].join('');
}

// Fritsch–Carlson monotone cubic interpolation: smooth, never overshoots.
export function monotonePath(pts) {
  const n = pts.length;
  if (n < 2) return pts.length ? `M${round(pts[0][0])} ${round(pts[0][1])}` : '';
  const dx = [];
  const m = [];
  for (let i = 0; i < n - 1; i += 1) {
    dx.push(pts[i + 1][0] - pts[i][0]);
    m.push((pts[i + 1][1] - pts[i][1]) / dx[i]);
  }
  const t = [m[0]];
  for (let i = 1; i < n - 1; i += 1) {
    if (m[i - 1] * m[i] <= 0) t.push(0);
    else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      t.push((w1 + w2) / (w1 / m[i - 1] + w2 / m[i]));
    }
  }
  t.push(m[n - 2]);
  let d = `M${round(pts[0][0])} ${round(pts[0][1])}`;
  for (let i = 0; i < n - 1; i += 1) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const h = dx[i] / 3;
    d += `C${round(x0 + h)} ${round(y0 + t[i] * h)} ${round(x1 - h)} ${round(y1 - t[i + 1] * h)} ${round(x1)} ${round(y1)}`;
  }
  return d;
}
