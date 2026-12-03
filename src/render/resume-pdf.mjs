// A one-page résumé (resume.pdf) built from the same model as the README, so a
// recruiter who wants a file gets one that is never out of date. Plain,
// single-column, real text: readable by people and by applicant-tracking
// systems alike. Printed with the Chrome that ships on GitHub's runners.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { html, plain, dots } from '../lib/text.mjs';
import { monthYear, longDay } from '../lib/dates.mjs';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

export function findChrome() {
  return CHROME_CANDIDATES.find((p) => existsSync(p)) ?? null;
}

const font = (dir, file) => `data:font/ttf;base64,${readFileSync(join(dir, file)).toString('base64')}`;
const bare = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const strong = (text) => html(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

export function renderResumeHtml(m, fontsDir, { writing: withWriting = true } = {}) {
  const p = m.person;
  const linkedin = p.links.find((l) => l.label === 'LinkedIn')?.url;
  const contact = [
    html(p.location),
    `<a href="mailto:${p.email}">${html(p.email)}</a>`,
    `<a href="${p.website}">${html(bare(p.website))}</a>`,
    `<a href="https://github.com/${p.github}">github.com/${html(p.github)}</a>`,
    linkedin ? `<a href="${linkedin}">${html(bare(linkedin))}</a>` : '',
  ].filter(Boolean).map((c) => `<span class="nw">${c}</span>`).join('<i>·</i>');

  const accent = p.headline_accent && p.headline.endsWith(p.headline_accent) ? p.headline_accent : '';
  const lead = accent ? p.headline.slice(0, -accent.length) : p.headline;

  const stats = m.tiles.map((t) => `<span><b>${html(t.value)}</b> ${html(t.label)}</span>`).join('');

  // resume: false keeps a role off the page; resume_highlights caps its bullets (one page).
  const roles = m.roles.filter((r) => r.resume !== false).map((r) => {
    const app = m.workApps.find((w) => w.role === r.company);
    const appLine = app?.installs
      ? `<li class="metric">${html(app.name)} on Google Play: ${dots([`${app.installs} installs`, app.rating ? `${app.rating}★` : '', app.ratings ? `${app.ratings.toLocaleString('en-US')} ratings` : ''])}</li>`
      : '';
    const items = (r.highlights ?? []).slice(0, r.resume_highlights ?? undefined).map((h) => `<li>${html(h)}</li>`).join('') + appLine;
    return `<div class="role">
      <div class="row"><h3>${html(r.position)} <span>· ${html(r.company)}</span></h3><time>${html(r.period)}</time></div>
      ${r.summary && !(r.highlights ?? []).length ? `<p>${html(plain(r.summary))}</p>` : ''}
      ${items ? `<ul>${items}</ul>` : ''}
    </div>`;
  }).join('');

  const apps = m.apps.map((a) => `<li><b><a href="${a.url}">${html(a.name)}</a></b> — ${html(a.tagline)} <em>${html(dots([a.installsShown && a.installs ? `${a.installs} installs` : 'Live on Google Play', ...a.proof], ' · '))}</em><br><span class="stack">${html(a.stack.join(' · '))}</span></li>`).join('');
  const pkgs = m.packages.map((pk) => `<li><b><a href="${pk.url}">${html(pk.name)}</a></b> — ${html(pk.title || pk.blurb)} <em>${html(dots([pk.version ? `v${pk.version} on pub.dev` : '', pk.platforms.length ? `${pk.platforms.length} platforms` : '', pk.license], ' · '))}</em><br><span class="stack">Flutter · Dart · Supabase · Postgres row-level security · Deno</span></li>`).join('');
  const code = m.repos.filter((r) => r.resume !== false && !m.apps.some((a) => a.source === r.url)).map((r) => `<li><b><a href="${r.url}">${html(r.title)}</a></b> — ${html(r.why)}</li>`).join('');
  const skills = m.skills.map((s) => `<tr><th>${html(s.name)}</th><td>${html(s.keywords.join(' · '))}</td></tr>`).join('');
  const writing = !withWriting ? '' : m.writing.selected.slice(0, 2).map((w) => `<li><a href="${w.url}">${html(w.title.replace(/\.$/, ''))}</a> <time>${monthYear(w.date)}</time></li>`).join('');
  const education = (m.education ?? []).map((e) => `<li><b>${html(e.degree ?? '')}</b>${e.institution ? ` · ${html(e.institution)}` : ''}${e.score ? ` · ${html(e.score)}` : ''}${e.end ? ` <time>${html(String(e.end))}</time>` : ''}</li>`).join('')
    + (m.awards ?? []).map((a) => `<li class="award">${html(a.title)}${a.awarder ? ` · ${html(a.awarder)}` : ''}</li>`).join('');

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${html(p.name)} — Résumé</title>
<style>
@font-face{font-family:Display;src:url(${font(fontsDir, 'InterDisplay-SemiBold.ttf')})}
@font-face{font-family:Text;font-weight:400;src:url(${font(fontsDir, 'Inter-Regular.ttf')})}
@font-face{font-family:Text;font-weight:600;src:url(${font(fontsDir, 'Inter-Medium.ttf')})}
@font-face{font-family:Mono;src:url(${font(fontsDir, 'JetBrainsMono-Medium.ttf')})}
@page{size:A4;margin:11mm 13mm 10mm}
*{box-sizing:border-box;margin:0;padding:0}
body{font:400 8.6pt/1.38 Text,sans-serif;color:#18181b}
.nw{white-space:nowrap}
a{color:inherit;text-decoration:none}
b{font-weight:600}
header{border-bottom:1.2pt solid #18181b;padding-bottom:6pt;margin-bottom:7pt}
h1{font:26pt/1 Display,sans-serif;letter-spacing:-.02em}
.headline{font:600 12pt/1.3 Text,sans-serif;color:#52525b;margin-top:4pt}
.headline span{color:#2F59ED}
.contact{font:7.6pt/1.4 Mono,monospace;color:#52525b;margin-top:6pt}
.contact i{font-style:normal;color:#a1a1aa;margin:0 5pt}
.stats{display:flex;gap:14pt;margin-top:6pt;font-size:8.4pt;color:#3f3f46}
.stats b{font:11pt Display,sans-serif;color:#18181b}
.summary{margin-bottom:6pt}
h2{font:7.2pt Mono,monospace;letter-spacing:.14em;text-transform:uppercase;color:#2F59ED;margin:8pt 0 3.5pt}
h3{font:600 9.6pt/1.3 Text,sans-serif}
h3 span{font-weight:400;color:#3f3f46}
.row{display:flex;justify-content:space-between;align-items:baseline;gap:8pt}
time{font:7.4pt Mono,monospace;color:#71717a;white-space:nowrap}
.role{margin-bottom:5pt}
.role p{margin:1pt 0 2pt;color:#27272a}
ul{padding-left:11pt}
li{margin:1.2pt 0}
li.metric{color:#2F59ED}
.list{list-style:none;padding:0}
.list li{margin:0 0 3pt}
em{font-style:normal;color:#2F59ED}
.stack{font:7.2pt Mono,monospace;color:#71717a}
table{border-collapse:collapse;width:100%}
.edu{display:grid;grid-template-columns:1fr 1fr;column-gap:12pt}.edu .award{grid-column:1/-1}
th{font:600 8.4pt Text,sans-serif;text-align:left;vertical-align:top;padding:1.2pt 10pt 1.2pt 0;white-space:nowrap;width:1%}
td{padding:1.2pt 0;color:#27272a}
footer{margin-top:9pt;padding-top:5pt;border-top:.6pt solid #e4e4e7;font:7pt Mono,monospace;color:#a1a1aa}
</style></head><body>
<header>
  <h1>${html(p.name)}</h1>
  <div class="headline">${html(lead)}${accent ? `<span>${html(accent)}</span>` : ''} ${html(p.stack_line)}.</div>
  <div class="contact">${contact}</div>
  <div class="stats">${stats}</div>
</header>
<p class="summary">${strong(m.intro)}</p>
<h2>Experience</h2>
${roles}
<h2>Products I built and ship alone</h2>
<ul class="list">${apps}${pkgs}</ul>
${code ? `<h2>Code worth reading</h2><ul class="list">${code}</ul>` : ''}
<h2>Skills</h2>
<table>${skills}</table>
${education ? `<h2>Education</h2><ul class="list edu">${education}</ul>` : ''}
${writing ? `<h2>Writing</h2><ul class="list">${writing}</ul>` : ''}
<footer>Live version: github.com/${html(p.github)} · rebuilt from live data on ${longDay(m.today)}</footer>
</body></html>`;
}

/** Prints the résumé. Returns false (and the caller moves on) when no Chrome is available. */
export async function writeResumePdf(htmlDoc, outPath) {
  const executablePath = findChrome();
  if (!executablePath) return { ok: false, reason: 'no Chrome found (set CHROME_PATH)' };
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.setContent(htmlDoc, { waitUntil: 'load' });
    await page.emulateMedia({ media: 'print' });
    const buf = await page.pdf({ path: outPath, format: 'A4', printBackground: true, preferCSSPageSize: true, tagged: true, outline: false });
    const pages = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    return { ok: true, pages };
  } finally {
    await browser.close();
  }
}
