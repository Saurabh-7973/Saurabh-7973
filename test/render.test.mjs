import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { XMLValidator } from 'fast-xml-parser';
import { render } from '../src/build.mjs';
import { replaceBlock, blockNames } from '../src/lib/markers.mjs';
import { config, live, ROOT } from './fixtures.mjs';

const TODAY = '2026-12-02';
const { files, model } = render(config(), live(), TODAY, ROOT);

test('every README block is filled and no placeholder leaks', () => {
  const md = files['README.md'];
  for (const name of blockNames(readFileSync(join(ROOT, 'README.md'), 'utf8'))) {
    const body = md.split(`<!-- profile:${name} -->`)[1].split(`<!-- /profile:${name} -->`)[0];
    assert.ok(body.trim().length > 0, `block "${name}" is empty`);
  }
  assert.doesNotMatch(md, /\{\{[^}]+\}\}/);
  assert.doesNotMatch(md, /undefined|NaN|\[object Object\]/);
});

test('README says the things a recruiter scans for, as text', () => {
  const md = files['README.md'];
  for (const needle of ['Saurabh', 'Mumbai', 'Bigul', '500K+ installs', 'Flutter', 'React Native', 'guidester', 'hello@saurabhupadhyay.in']) {
    assert.ok(md.includes(needle), `README is missing "${needle}"`);
  }
});

test('README links are absolute https or repo-relative', () => {
  const links = [...files['README.md'].matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
  assert.ok(links.length > 20);
  for (const l of links) assert.match(l, /^(https:\/\/|mailto:|\.\/)/, `odd link: ${l}`);
});

test('banners are well-formed SVG with a title, in every variant', () => {
  for (const f of ['banner-dark.svg', 'banner-light.svg', 'banner-dark-phone.svg', 'banner-light-phone.svg']) {
    const svg = files[`assets/${f}`];
    assert.equal(XMLValidator.validate(svg), true, `${f} is not valid XML`);
    assert.match(svg, /<title id="title">Saurabh Upadhyay/);
    assert.ok(svg.length < 150_000, `${f} is ${svg.length} bytes`);
    assert.doesNotMatch(svg, /NaN|undefined/);
  }
});

test('resume.json follows JSON Resume and carries the work history', () => {
  const r = JSON.parse(files['resume.json']);
  assert.equal(r.basics.name, 'Saurabh Upadhyay');
  assert.equal(r.basics.email, 'hello@saurabhupadhyay.in');
  assert.ok(r.work.some((w) => w.name === 'Bonanza Portfolio Ltd' && !w.endDate));
  assert.ok(r.work.some((w) => w.name === 'Intellect Software Solutions' && w.endDate === '2025-07'));
  assert.ok(!r.work.some((w) => w.name === 'PPFAS Mutual Fund'), 'future role leaked');
  assert.ok(r.projects.length >= 5);
  assert.match(r.meta.lastModified, /^2026-12-02/);
});

test('llms.txt and RECRUITERS.md are plain and current', () => {
  assert.match(files['llms.txt'], /^# Saurabh Upadhyay\n\n> /);
  assert.doesNotMatch(files['llms.txt'], /\*\*/);
  assert.match(files['RECRUITERS.md'], /Flutter Developer, Bonanza Portfolio Ltd \(Bigul\)/);
});

test('markers: replace, and fail loudly when missing', () => {
  const doc = 'a\n<!-- profile:x -->\nold\n<!-- /profile:x -->\nb';
  assert.equal(replaceBlock(doc, 'x', 'new'), 'a\n<!-- profile:x -->\nnew\n<!-- /profile:x -->\nb');
  assert.throws(() => replaceBlock(doc, 'y', 'z'), /no "<!-- profile:y -->"/);
  assert.throws(() => replaceBlock('<!-- profile:x -->', 'x', 'z'), /never closed/);
});

test('model exposes counts the banner uses', () => {
  assert.equal(model.counts.apps, 3);
  assert.equal(model.counts.packages, 1);
  assert.equal(model.tiles.length, 3);
});

test('resume page is one self-contained, current document', async () => {
  const { renderResumeHtml } = await import('../src/render/resume-pdf.mjs');
  const doc = renderResumeHtml(model, join(ROOT, 'assets/fonts'));
  assert.match(doc, /<h1>Saurabh Upadhyay<\/h1>/);
  assert.match(doc, /Bonanza Portfolio Ltd/);
  assert.match(doc, /500K\+ installs/);
  assert.doesNotMatch(doc, /PPFAS/, 'future role leaked into the résumé');
  assert.doesNotMatch(doc, /undefined|NaN|\{\{/);
  assert.match(doc, /data:font\/ttf;base64,/);
});
