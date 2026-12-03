// Google Play: live listing data for each app, and the developer page so new
// apps are picked up without anyone touching profile.yml.

import gplay from 'google-play-scraper';

const pick = (a) => ({
  id: a.appId,
  title: a.title ?? '',
  summary: a.summary ?? '',
  installs: a.installs ?? '',
  minInstalls: a.minInstalls ?? null,
  score: typeof a.score === 'number' ? Math.round(a.score * 10) / 10 : null,
  ratings: a.ratings ?? null,
  updated: a.updated ? new Date(a.updated).toISOString().slice(0, 10) : '',
  released: a.released ?? '',
  version: a.version && a.version !== 'VARY' ? a.version : '',
  genre: a.genre ?? '',
  icon: a.icon ?? '',
  // Canonical listing URL, without the scraper's hl/gl query parameters.
  url: `https://play.google.com/store/apps/details?id=${a.appId}`,
  developer: a.developer ?? '',
});

export async function fetchApp(appId, country = 'in') {
  return pick(await gplay.app({ appId, lang: 'en', country }));
}

export async function fetchDeveloperAppIds(devId, country = 'in') {
  const list = await gplay.developer({ devId, lang: 'en', country, num: 60 });
  return list.map((a) => a.appId);
}

/** Every app id we care about, fetched one by one so one failure doesn't sink the rest. */
export async function fetchApps(ids, country = 'in') {
  const out = {};
  const errors = [];
  for (const id of ids) {
    try {
      out[id] = await fetchApp(id, country);
    } catch (err) {
      errors.push(`${id}: ${err.message}`);
    }
  }
  return { apps: out, errors };
}
