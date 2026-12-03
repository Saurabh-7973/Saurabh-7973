import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { XMLValidator } from 'fast-xml-parser';
import { sniffImage, iconSvg, syncIcons, playIconUrl } from '../src/icons.mjs';

// A real 1x1 PNG, and the header of a WebP file.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(8)]);

test('sniffImage knows the formats Play serves and rejects the rest', () => {
  assert.equal(sniffImage(PNG), 'image/png');
  assert.equal(sniffImage(WEBP), 'image/webp');
  assert.equal(sniffImage(Buffer.from('<!doctype html><html>')), null);
  assert.equal(sniffImage(Buffer.alloc(0)), null);
});

test('playIconUrl swaps whatever size suffix Play gave for 128 px WebP', () => {
  assert.equal(playIconUrl('https://play-lh.googleusercontent.com/abc=w240-h480-rw'), 'https://play-lh.googleusercontent.com/abc=s128-rw');
  assert.equal(playIconUrl('https://play-lh.googleusercontent.com/abc'), 'https://play-lh.googleusercontent.com/abc=s128-rw');
});

test('iconSvg is valid SVG with rounded corners and the image inline', () => {
  const svg = iconSvg(PNG, 'image/png');
  assert.equal(XMLValidator.validate(svg), true);
  assert.match(svg, /rx="28"/);
  assert.match(svg, /href="data:image\/png;base64,iVBOR/);
});

test('syncIcons writes, keeps last good files on failure, and drops stale ones', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'icons-'));
  const apps = [{ id: 'a.one', icon: 'https://x/a=s512' }, { id: 'b.two', icon: 'https://x/b=s512' }, { id: 'c.none', icon: '' }];
  const ok = async () => PNG;

  const first = await syncIcons(apps, dir, { fetchBytes: ok });
  assert.deepEqual(first.files, { 'a.one': 'a.one.svg', 'b.two': 'b.two.svg' });
  assert.deepEqual(first.errors, []);

  // Same bytes: the file is left alone (no churn in the daily commit).
  const before = statSync(join(dir, 'a.one.svg')).mtimeMs;
  await new Promise((r) => setTimeout(r, 20));
  await syncIcons(apps, dir, { fetchBytes: ok });
  assert.equal(statSync(join(dir, 'a.one.svg')).mtimeMs, before);

  // Download fails, or returns a web page: the old file stays.
  const down = await syncIcons(apps, dir, { fetchBytes: async (u) => (u.includes('/a') ? Buffer.from('<html>') : Promise.reject(new Error('HTTP 503'))) });
  assert.deepEqual(down.files, { 'a.one': 'a.one.svg', 'b.two': 'b.two.svg' });
  assert.equal(down.errors.length, 2);

  // An app that's gone loses its icon; offline runs only read what's there.
  writeFileSync(join(dir, 'old.app.svg'), '<svg/>');
  await syncIcons(apps.slice(0, 1), dir, { fetchBytes: ok });
  assert.ok(!existsSync(join(dir, 'b.two.svg')));
  assert.ok(!existsSync(join(dir, 'old.app.svg')));
  const offline = await syncIcons(apps, dir, { offline: true, fetchBytes: () => assert.fail('fetched while offline') });
  assert.deepEqual(offline.files, { 'a.one': 'a.one.svg' });
  assert.match(readFileSync(join(dir, 'a.one.svg'), 'utf8'), /^<svg /);
});
