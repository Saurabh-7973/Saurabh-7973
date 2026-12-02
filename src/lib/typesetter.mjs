// Turns text into SVG outlines with real kerning, so the banner looks the same
// on every machine: no web fonts to load, nothing for an image proxy to block.
//
// Each glyph is drawn once into <defs> (in font units) and placed with <use>,
// which keeps a banner with ~200 letters to a few dozen kilobytes.

import { readFileSync } from 'node:fs';
import opentype from 'opentype.js';

export class Typesetter {
  /** @param {Record<string, string>} fontFiles key -> path to a .ttf */
  constructor(fontFiles) {
    this.fonts = {};
    for (const [key, file] of Object.entries(fontFiles)) {
      const buf = readFileSync(file);
      this.fonts[key] = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    }
    this.defs = new Map(); // id -> path data
  }

  font(key) {
    const f = this.fonts[key];
    if (!f) throw new Error(`Unknown font "${key}"`);
    return f;
  }

  /** Glyph run with kerning and optional tracking (in em). */
  layout(key, text, size, tracking = 0) {
    const font = this.font(key);
    const scale = size / font.unitsPerEm;
    const glyphs = font.stringToGlyphs(String(text));
    const placed = [];
    let x = 0;
    glyphs.forEach((g, i) => {
      placed.push({ glyph: g, x });
      let adv = (g.advanceWidth ?? 0) * scale;
      const next = glyphs[i + 1];
      if (next) adv += font.getKerningValue(g, next) * scale + tracking * size;
      x += adv;
    });
    return { placed, width: x, scale, font };
  }

  /** Advance width of `text` at `size` px. */
  measure(key, text, size, tracking = 0) {
    return this.layout(key, text, size, tracking).width;
  }

  /** Largest size (<= size) at which `text` fits in `maxWidth`. */
  fit(key, text, size, maxWidth, tracking = 0, min = 8) {
    let s = size;
    while (s > min && this.measure(key, text, s, tracking) > maxWidth) s -= 0.5;
    return s;
  }

  glyphId(key, glyph) {
    const id = `${key}-${glyph.index}`;
    if (!this.defs.has(id)) {
      const font = this.font(key);
      // Path at 1 unit per font unit, baseline at y=0, y pointing down.
      const d = glyph.getPath(0, 0, font.unitsPerEm).toPathData(0);
      this.defs.set(id, d);
    }
    return id;
  }

  /**
   * SVG for one line of text.
   * @param {object} o
   * @param {string} o.font font key
   * @param {string} o.text
   * @param {number} o.x
   * @param {number} o.y baseline
   * @param {number} o.size px
   * @param {string} [o.fill] CSS colour or class-driven var
   * @param {'start'|'middle'|'end'} [o.anchor]
   * @param {number} [o.tracking] em
   * @param {string} [o.cls] class attribute
   */
  text({ font, text, x, y, size, fill, anchor = 'start', tracking = 0, cls, opacity }) {
    if (text === undefined || text === null || String(text) === '') return { svg: '', width: 0 };
    const run = this.layout(font, text, size, tracking);
    let ox = x;
    if (anchor === 'middle') ox -= run.width / 2;
    if (anchor === 'end') ox -= run.width;
    const s = round(run.scale, 6);
    const uses = run.placed
      .filter(({ glyph }) => glyph.path && glyph.path.commands && glyph.path.commands.length)
      .map(({ glyph, x: gx }) => {
        const id = this.glyphId(font, glyph);
        return `<use href="#${id}" transform="matrix(${s} 0 0 ${s} ${round(ox + gx)} ${round(y)})"/>`;
      })
      .join('');
    const attrs = [
      cls ? `class="${cls}"` : '',
      fill ? `fill="${fill}"` : '',
      opacity !== undefined ? `opacity="${opacity}"` : '',
    ].filter(Boolean).join(' ');
    return { svg: `<g ${attrs}>${uses}</g>`, width: run.width, x: ox };
  }

  /** <defs> holding every glyph drawn so far. */
  glyphDefs() {
    return [...this.defs.entries()].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('');
  }
}

export function round(n, digits = 2) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}
