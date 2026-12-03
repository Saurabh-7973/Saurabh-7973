// Turns profile.yml + live data into one plain object every renderer reads.
// Pure: same inputs, same output — which is what makes it testable.

import { toDay, monthYear, longDay, daysBetween } from './lib/dates.mjs';
import { numberWords, formatInt, compactInstalls, installFloor, squash } from './lib/text.mjs';

const LOG_WINDOW_DAYS = 400;

/**
 * @param {object} cfg   parsed profile.yml
 * @param {object} live  { repos, contributions, packages, apps, developerAppIds, posts }
 * @param {string} today YYYY-MM-DD in the profile's time zone
 */
export function buildModel(cfg, live, today) {
  const L = {
    repos: live.repos ?? null,
    contributions: live.contributions ?? null,
    packages: live.packages ?? [],
    apps: live.apps ?? {},
    developerAppIds: live.developerAppIds ?? null,
    posts: live.posts ?? [],
    iconFiles: live.iconFiles ?? {},
  };

  const roles = buildRoles(cfg.experience, today);
  // Side work (side: true) never counts as the current job.
  const jobs = roles.filter((r) => !r.side);
  const current = jobs.find((r) => r.current) ?? jobs[0] ?? roles[0] ?? null;

  const { apps, upcoming } = buildApps(cfg.play, L, today);
  const workApps = buildWorkApps(roles, L.apps);
  const packages = buildPackages(cfg.pubdev, L.packages);
  const repos = buildRepos(cfg.repos ?? [], L.repos);
  const writing = buildWriting({ ...(cfg.writing ?? {}), followers: live.mediumFollowers ?? cfg.writing?.followers }, L.posts);
  const contributions = buildContributions(L.contributions);

  const vars = {
    apps: String(apps.length),
    apps_words: numberWords(apps.length),
    apps_noun: apps.length === 1 ? 'app' : 'apps',
    packages: String(packages.length),
    packages_words: numberWords(packages.length),
    packages_noun: packages.length === 1 ? 'package' : 'packages',
    products: String(apps.length + packages.length),
    app_names: listWords(apps.map((a) => a.short)),
    followers: writing.followers ? formatInt(writing.followers) : '',
    posts: writing.posts ? String(writing.posts) : '',
    contributions: contributions ? formatInt(contributions.total) : '',
  };
  const allApps = { ...Object.fromEntries(workApps.map((w) => [w.id, w])), ...Object.fromEntries(apps.map((a) => [a.id, a])) };
  // A number that can't be filled (source down, nothing cached) takes its
  // parenthetical with it rather than leaving "{{...}}" on the page.
  const fill = (s) => fillVars(s, vars, allApps)
    .replace(/\s*\([^()]*\{\{[^}]+\}\}[^()]*\)/g, '')
    .replace(/\{\{[^}]+\}\}\s*/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  const fillStrict = (s) => fillVars(s, vars, allApps);

  // Role summaries and highlights take the same placeholders as the intro.
  const shownRoles = roles.map((r) => ({
    ...r,
    summary: r.summary ? fill(squash(r.summary)) : '',
    highlights: (r.highlights ?? []).map((h) => fill(squash(h))).filter(Boolean),
  }));

  const intro = [current?.intro ? fill(squash(current.intro)) : '', cfg.intro_tail ? fill(squash(cfg.intro_tail)) : '']
    .filter(Boolean)
    .join(' ');

  const tiles = (cfg.banner?.tiles ?? []).map((t) => {
    const role = t.role ? roles.find((r) => r.company === t.role) : null;
    const past = role ? !role.current : false;
    return {
      value: fillStrict(t.value ?? ''),
      label: fill(t.label ?? ''),
      sub: fill(past && t.sub_past ? t.sub_past : t.sub ?? ''),
    };
  }).filter((t) => t.value && !t.value.includes('{{'));

  const availability = cfg.availability?.[cfg.availability?.status] ?? '';

  const log = buildLog(cfg, { apps, packages, repos, writing }, today).slice(0, 6);

  return {
    today,
    todayLabel: longDay(today),
    person: { ...cfg.person, links: (cfg.person.links ?? []) },
    availability: { status: cfg.availability.status, text: squash(availability) },
    roles: shownRoles.filter((r) => r.visible),
    current: shownRoles.find((r) => r.company === current?.company) ?? current,
    intro,
    apps,
    upcoming,
    workApps,
    packages,
    repos,
    writing,
    contributions,
    tiles,
    log,
    skills: cfg.skills ?? [],
    education: cfg.education ?? [],
    awards: cfg.awards ?? [],
    experienceYears: yearsSince(cfg.person.experience_since, today),
    counts: { apps: apps.length, packages: packages.length, products: apps.length + packages.length },
    vars,
  };
}

// ── roles ────────────────────────────────────────────────────────────────────

export function buildRoles(experience = [], today) {
  return experience
    .map((r) => {
      const start = toDay(r.start);
      const end = r.end ? toDay(r.end) : null;
      const visible = start <= today;
      const current = visible && (!end || end >= today);
      const period = `${monthYear(start)} – ${current ? 'now' : end ? monthYear(end) : 'now'}`;
      return { ...r, start, end, visible, current, period };
    })
    .filter((r) => r.visible)
    .sort((a, b) => (a.start < b.start ? 1 : -1));
}

// ── apps ─────────────────────────────────────────────────────────────────────

function appView(entry, live, play, iconFile = '') {
  const installsShown = live && installFloor(live.installs, live.minInstalls) >= (play.show_installs_from ?? 0);
  const ratingShown = live && live.score && (live.ratings ?? 0) >= (play.show_rating_from_reviews ?? 0);
  return {
    id: entry.id,
    name: entry.name ?? live?.title ?? entry.id,
    short: entry.short ?? entry.name ?? live?.title ?? entry.id,
    tagline: squash(entry.tagline ?? live?.summary ?? ''),
    proof: entry.proof ?? [],
    detail: squash(entry.detail ?? ''),
    stack: entry.stack ?? [],
    source: entry.source ?? '',
    demo: entry.demo ?? '',
    site: entry.site ?? '',
    url: `https://play.google.com/store/apps/details?id=${entry.id}`,
    icon: live?.icon ?? '',
    iconFile,
    installs: live ? compactInstalls(live.installs, live.minInstalls) : '',
    installsShown: Boolean(installsShown),
    rating: ratingShown ? live.score.toFixed(1) : '',
    ratings: live?.ratings ?? null,
    updated: live?.updated ?? '',
    released: live?.released ?? '',
    auto: Boolean(entry.auto),
    live: Boolean(live),
  };
}

export function buildApps(play = {}, L, today) {
  const listed = play.apps ?? [];
  const upcomingCfg = play.upcoming ?? [];
  const devIds = L.developerAppIds; // null when unknown (source down, no cache)
  const isLive = (id) => Boolean(id) && (devIds ? devIds.includes(id) : Boolean(L.apps[id]));

  const apps = [];
  for (const entry of listed) {
    // A listed app that has vanished from the developer page (unpublished) drops out.
    if (devIds && !devIds.includes(entry.id) && !L.apps[entry.id]) continue;
    apps.push(appView(entry, L.apps[entry.id], play, L.iconFiles[entry.id]));
  }
  // Upcoming apps that went live move up on their own.
  const upcoming = [];
  for (const u of upcomingCfg) {
    if (isLive(u.id)) apps.push(appView({ ...u, tagline: u.tagline }, L.apps[u.id], play, L.iconFiles[u.id]));
    else upcoming.push({ ...u, tagline: squash(u.tagline ?? '') });
  }
  // Anything else on the developer page that profile.yml doesn't know yet.
  for (const id of devIds ?? []) {
    if (apps.some((a) => a.id === id)) continue;
    if (upcomingCfg.some((u) => u.id === id)) continue;
    apps.push(appView({ id, auto: true }, L.apps[id], play, L.iconFiles[id]));
  }
  return { apps, upcoming };
}

function buildWorkApps(roles, liveApps) {
  return roles
    .filter((r) => r.product_app)
    .map((r) => {
      const live = liveApps[r.product_app];
      return {
        id: r.product_app,
        name: live?.title ?? r.product ?? r.product_app,
        url: `https://play.google.com/store/apps/details?id=${r.product_app}`,
        installs: live ? compactInstalls(live.installs, live.minInstalls) : '',
        installsShown: Boolean(live),
        rating: live?.score ? live.score.toFixed(1) : '',
        ratings: live?.ratings ?? null,
        icon: live?.icon ?? '',
        updated: live?.updated ?? '',
        role: r.company,
      };
    });
}

// ── packages ─────────────────────────────────────────────────────────────────

export function buildPackages(pubdev = {}, livePackages = []) {
  const overrides = pubdev.packages ?? {};
  const names = new Set([...livePackages.map((p) => p.name)]);
  // If pub.dev was unreachable and nothing is cached, fall back to the names in profile.yml.
  if (names.size === 0) Object.keys(overrides).forEach((n) => names.add(n));
  return [...names].sort().map((name) => {
    const live = livePackages.find((p) => p.name === name) ?? {};
    const o = overrides[name] ?? {};
    return {
      name,
      url: live.url ?? `https://pub.dev/packages/${name}`,
      title: squash(o.title ?? ''),
      blurb: squash(o.blurb ?? live.description ?? ''),
      version: live.version ?? '',
      published: live.published ? toDay(live.published) : '',
      firstPublished: live.versions?.length ? toDay(live.versions[0].published) : '',
      points: live.points ?? null,
      maxPoints: live.maxPoints ?? null,
      likes: live.likes ?? null,
      downloads30: live.downloads30 ?? null,
      platforms: live.platforms ?? [],
      license: live.license ?? '',
      publisher: live.publisher ?? '',
      source: o.source ?? live.repository ?? '',
      try: o.try ?? '',
      dashboard: o.dashboard ?? '',
      media: o.media ?? '',
      mediaAlt: squash(o.media_alt ?? ''),
      worthReading: o.worth_reading ?? [],
      showPointsFrom: o.show_points_from ?? pubdev.show_points_from ?? 0,
      live: Boolean(live.version),
    };
  });
}

// ── repos ────────────────────────────────────────────────────────────────────

export function buildRepos(list, liveRepos) {
  return list
    .map((r) => {
      const live = liveRepos ? liveRepos.find((x) => x.name.toLowerCase() === r.name.toLowerCase()) : undefined;
      // Known list but repo missing (made private, renamed): leave it out rather than link to a 404.
      if (liveRepos && !live) return null;
      return {
        name: r.name,
        title: r.title ?? r.name,
        why: squash(r.why ?? live?.description ?? ''),
        stack: r.stack ?? [],
        url: live?.url ?? `https://github.com/${r.owner ?? 'Saurabh-7973'}/${r.name}`,
        description: live?.description ?? '',
        language: live?.language ?? '',
        stars: live?.stars ?? 0,
        pushedAt: live?.pushedAt ? toDay(live.pushedAt) : '',
        createdAt: live?.createdAt ? toDay(live.createdAt) : '',
        license: live?.license ?? '',
        resume: r.resume !== false,
      };
    })
    .filter(Boolean);
}

// ── writing ──────────────────────────────────────────────────────────────────

export function buildWriting(w, posts = []) {
  const exclude = (w.exclude ?? []).map((s) => s.toLowerCase());
  const topics = (w.topics ?? []).map((t) => t.toLowerCase());
  const onTopic = (p) => !topics.length
    || (p.categories ?? []).some((c) => c.toLowerCase().split(/[-\s]+/).some((tok) => topics.includes(tok)));
  const kept = posts
    .filter((p) => onTopic(p))
    .filter((p) => !exclude.some((x) => p.url.toLowerCase().includes(x)))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const latest = kept.slice(0, w.latest_count ?? 3);
  const featured = (w.featured ?? w.most_read ?? []).map((p) => ({ ...p, date: toDay(p.date), featured: true }));
  const talks = (w.talks ?? []).map((p) => ({ ...p, date: toDay(p.date) }));
  // One list, newest first: the latest posts plus the most-read ones.
  const selected = [];
  for (const p of [...latest, ...featured]) {
    const dup = selected.find((s) => sameUrl(s.url, p.url));
    if (dup) { dup.featured = dup.featured || p.featured; continue; }
    selected.push({ ...p });
  }
  selected.sort((a, b) => (a.date < b.date ? 1 : -1));
  return {
    profile: w.profile ?? '',
    all: w.all ?? w.profile ?? '',
    followers: w.followers ?? null,
    posts: w.posts ?? null,
    latest,
    feedPosts: kept.filter((p) => !talks.some((t) => sameUrl(t.url, p.url))),
    featured,
    talks,
    selected: selected.filter((p) => !talks.some((t) => sameUrl(t.url, p.url))).slice(0, w.show ?? 5),
  };
}

function sameUrl(a, b) {
  const norm = (u) => String(u ?? '').toLowerCase().replace(/[?#].*$/, '').replace(/\/$/, '');
  return norm(a) === norm(b);
}

// ── contributions ────────────────────────────────────────────────────────────

export function buildContributions(c) {
  if (!c || !Array.isArray(c.days) || c.days.length === 0) return null;
  const days = [...c.days].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  let run = 0;
  const cumulative = days.map(([d, n]) => { run += n; return [d, run]; });
  // If the year opens with a long quiet stretch, start the chart a week before
  // the first contribution and say so, instead of drawing months of flat line.
  const firstActive = days.findIndex(([, n]) => n > 0);
  const trimmed = firstActive > 45;
  const startIdx = trimmed ? Math.max(0, firstActive - 7) : 0;
  const windowFrom = days[startIdx][0];
  return {
    total: c.total ?? run,
    from: days[0][0],
    to: days[days.length - 1][0],
    windowFrom,
    windowLabel: trimmed ? `SINCE ${monthYear(days[firstActive][0]).toUpperCase()}` : '12 MONTHS',
    cumulative: cumulative.slice(startIdx),
    daily: days,
  };
}

// ── shipping log ─────────────────────────────────────────────────────────────

export function buildLog(cfg, { apps, packages, repos, writing }, today) {
  const events = [];
  const recent = (d) => d && d <= today && daysBetween(d, today) <= LOG_WINDOW_DAYS;
  const add = (date, text, url, kind) => { if (recent(date)) events.push({ date, text, url, kind }); };

  for (const a of apps) {
    if (a.updated) add(a.updated, `Shipped an update to **${a.short}** on Google Play`, a.url, 'play');
    const rel = parseLooseDate(a.released);
    if (rel && rel !== a.updated) add(rel, `Launched **${a.short}** on Google Play`, a.url, 'play');
  }
  for (const p of packages) {
    if (p.published && p.version) add(p.published, `Published **${p.name} ${p.version}** to pub.dev`, `${p.url}/changelog`, 'pubdev');
    if (p.firstPublished && p.firstPublished !== p.published) add(p.firstPublished, `First release of **${p.name}** on pub.dev`, p.url, 'pubdev');
  }
  for (const r of repos) {
    if (r.createdAt) add(r.createdAt, `New repo: **${r.title}**`, r.url, 'github');
  }
  for (const post of writing.feedPosts) add(post.date, `Wrote “${post.title}”`, post.url, 'writing');
  for (const e of cfg.log ?? []) add(toDay(e.date), e.text, e.url ?? '', 'note');

  const seen = new Set();
  return events
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .filter((e) => (seen.has(e.text) ? false : seen.add(e.text)));
}

const MONTH_INDEX = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

/** "Oct 5, 2026" -> "2026-10-05" without letting the machine's time zone shift the day. */
export function parseLooseDate(s) {
  if (!s) return '';
  const m = String(s).trim().match(/^([A-Za-z]{3})[a-z]*\.? (\d{1,2}), (\d{4})$/);
  if (m && MONTH_INDEX[m[1].toLowerCase()]) {
    return `${m[3]}-${String(MONTH_INDEX[m[1].toLowerCase()]).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(String(s))) return String(s).slice(0, 10);
  return '';
}

// ── placeholders ─────────────────────────────────────────────────────────────

export function fillVars(text, vars, apps) {
  return String(text ?? '').replace(/\{\{\s*([a-z_]+)(?::([^}\s]+))?\s*\}\}/gi, (whole, key, arg) => {
    if (arg) {
      const app = apps[arg];
      if (!app) return whole;
      if (key === 'installs') return app.installs || whole;
      if (key === 'rating') return app.rating || whole;
      return whole;
    }
    return vars[key] !== undefined && vars[key] !== '' ? vars[key] : whole;
  });
}

/** ['a', 'b', 'c'] -> "a, b and c" */
export function listWords(items) {
  const xs = items.filter(Boolean);
  return xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : (xs[0] ?? '');
}

/** Whole years from "YYYY-MM" to today ("2023-09", "2026-12-03" -> 3); null without a start. */
export function yearsSince(start, today) {
  const m = String(start ?? '').match(/^(\d{4})-(\d{2})/);
  if (!m) return null;
  const [y, mo] = [Number(m[1]), Number(m[2])];
  const [ty, tm] = String(today).split('-').map(Number);
  return Math.floor(((ty - y) * 12 + (tm - mo)) / 12);
}
