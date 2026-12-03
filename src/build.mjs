#!/usr/bin/env node
// Builds every generated file in the profile repository.
//
//   node src/build.mjs              fetch live data, then build
//   node src/build.mjs --offline    build from data/cache.json only
//   node src/build.mjs --today=2027-02-08   pretend it's another day (preview)
//
// Live sources that fail fall back to their last good value in data/cache.json;
// the run only fails when profile.yml itself is broken.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadConfig } from './config.mjs';
import { SourceCache } from './cache.mjs';
import { buildModel } from './model.mjs';
import { todayIn, toDay } from './lib/dates.mjs';
import { replaceBlocks } from './lib/markers.mjs';
import { fetchRepos, fetchContributions } from './sources/github.mjs';
import { fetchPublisher } from './sources/pubdev.mjs';
import { fetchApps, fetchDeveloperAppIds } from './sources/play.mjs';
import { fetchFeed } from './sources/feed.mjs';
import { request } from './sources/http.mjs';
import { syncIcons } from './icons.mjs';
import { renderBlocks } from './render/readme.mjs';
import { renderBanner } from './render/banner.mjs';
import { renderResume, renderLlms, renderRecruiters } from './render/documents.mjs';
import { renderResumeHtml, writeResumePdf } from './render/resume-pdf.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = new Map(process.argv.slice(2).map((a) => {
  const [k, v] = a.replace(/^--/, '').split('=');
  return [k, v ?? true];
}));

export async function collect(cfg, cache, { offline }) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
  const user = cfg.person.github;
  const country = cfg.play.country ?? 'in';

  const repos = await cache.use('github.repos', () => fetchRepos(user, token), {
    offline,
    validate: (v, old) => (Array.isArray(v) && (v.length > 0 || !old?.length) ? null : 'GitHub returned no repositories'),
  });

  const contributions = await cache.use('github.contributions', () => fetchContributions(user, token), {
    offline,
    validate: (v) => (v?.days?.length ? null : 'empty contribution calendar'),
  });

  const packages = await cache.use('pubdev.packages', () => fetchPublisher(cfg.pubdev.publisher), {
    offline,
    validate: (v, old) => (Array.isArray(v) && (v.length > 0 || !old?.length) ? null : 'pub.dev returned no packages'),
  });

  const developerAppIds = await cache.use('play.developer', () => fetchDeveloperAppIds(cfg.play.developer_id, country), {
    offline,
    validate: (v, old) => (Array.isArray(v) && (v.length > 0 || !old?.length) ? null : 'developer page listed no apps'),
  });

  // Every app we might show: listed, upcoming, discovered, and apps from work.
  const ids = new Set([
    ...(cfg.play.apps ?? []).map((a) => a.id),
    ...(cfg.play.upcoming ?? []).map((a) => a.id).filter(Boolean).filter((id) => (developerAppIds ?? []).includes(id)),
    ...(developerAppIds ?? []),
    ...(cfg.experience ?? []).map((r) => r.product_app).filter(Boolean),
  ]);
  const cachedApps = cache.get('play.apps') ?? {};
  const apps = { ...cachedApps };
  if (!offline) {
    const { apps: fresh, errors } = await fetchApps([...ids], country);
    Object.assign(apps, fresh);
    cache.data['play.apps'] = { value: apps, fetchedAt: new Date().toISOString() };
    cache.report.push({ key: 'play.apps', status: errors.length ? (Object.keys(fresh).length ? 'partial' : 'stale') : 'live', error: errors.join(' | ') || undefined });
  } else {
    cache.report.push({ key: 'play.apps', status: Object.keys(cachedApps).length ? 'cached' : 'missing' });
  }

  const posts = cfg.writing?.feed
    ? await cache.use('writing.posts', () => fetchFeed(cfg.writing.feed), {
      offline,
      validate: (v, old) => (Array.isArray(v) && (v.length > 0 || !old?.length) ? null : 'feed had no posts'),
    })
    : [];

  // Rounded icons for the apps under "Apps I've shipped" (see src/icons.mjs).
  const shown = [...new Set([...(cfg.play.apps ?? []).map((a) => a.id), ...(developerAppIds ?? [])])];
  const icons = await syncIcons(
    shown.map((id) => ({ id, icon: apps[id]?.icon ?? '' })),
    join(ROOT, 'assets/icons'),
    { offline, fetchBytes: (url) => request(url, { as: 'buffer', timeoutMs: 15_000 }) },
  );
  cache.report.push({
    key: 'play.icons',
    status: `${Object.keys(icons.files).length} of ${shown.length}${offline ? ' (on disk)' : ''}`,
    error: icons.errors.join(' | ') || undefined,
  });

  // Medium's profile page sits behind a bot challenge for GitHub's runners, so
  // the follower count stays a hand-kept number in profile.yml.
  return { repos, contributions, packages, developerAppIds, apps, posts, iconFiles: icons.files };
}

export function render(cfg, live, today, root = ROOT) {
  const model = buildModel(cfg, live, today);
  const files = {};

  const readmePath = join(root, 'README.md');
  files['README.md'] = replaceBlocks(readFileSync(readmePath, 'utf8'), renderBlocks(model));
  const fonts = join(root, 'assets/fonts');
  files['assets/banner-dark.svg'] = renderBanner(model, 'dark', fonts, 'wide');
  files['assets/banner-light.svg'] = renderBanner(model, 'light', fonts, 'wide');
  // Phones get one file that carries both themes (see banner() in readme.mjs).
  files['assets/banner-phone.svg'] = renderBanner(model, 'auto', fonts, 'tall');
  files['resume.json'] = renderResume(model);
  files['llms.txt'] = renderLlms(model);
  files['RECRUITERS.md'] = renderRecruiters(model);
  return { model, files, resumeHtml: renderResumeHtml(model, fonts) };
}

async function main() {
  const cfg = loadConfig(join(ROOT, 'profile.yml'));
  const offline = Boolean(args.get('offline'));
  const today = args.get('today') ? toDay(args.get('today')) : todayIn(cfg.person.timezone);

  const cache = new SourceCache(join(ROOT, 'data/cache.json'));
  const live = await collect(cfg, cache, { offline });
  const { model, files, resumeHtml } = render(cfg, live, today);

  for (const [rel, content] of Object.entries(files)) {
    const abs = join(ROOT, rel);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
  if (!offline) cache.save();

  // resume.pdf: printed with the runner's Chrome; skipped (not failed) without one.
  // Writing is the first thing to go when the page runs over.
  const print = (doc) => writeResumePdf(doc, join(ROOT, 'resume.pdf')).catch((err) => ({ ok: false, reason: err.message }));
  let pdf = await print(resumeHtml);
  let trimmed = false;
  if (pdf.ok && pdf.pages > 1) {
    pdf = await print(renderResumeHtml(model, join(ROOT, 'assets/fonts'), { writing: false }));
    trimmed = true;
  }
  cache.report.push({
    key: 'resume.pdf',
    status: pdf.ok ? `built, ${pdf.pages} page${pdf.pages === 1 ? '' : 's'}${trimmed ? ' (without Writing)' : ''}` : 'skipped',
    error: pdf.ok ? (pdf.pages > 1 ? 'runs past one page — trim profile.yml' : undefined) : pdf.reason,
  });

  const width = Math.max(...cache.report.map((r) => r.key.length));
  console.log(`Profile built for ${today}${offline ? ' (offline)' : ''}`);
  for (const r of cache.report) console.log(`  ${r.key.padEnd(width)}  ${r.status}${r.error ? `  — ${r.error}` : ''}`);
  console.log(`  apps ${model.counts.apps} · packages ${model.counts.packages} · repos ${model.repos.length} · log ${model.log.length}`);
  const unresolved = files['README.md'].match(/\{\{[^}]+\}\}/g);
  if (unresolved) {
    console.error(`Unfilled placeholders in README: ${[...new Set(unresolved)].join(', ')}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
