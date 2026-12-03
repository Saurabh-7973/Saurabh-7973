// RSS (Medium) -> [{ title, url, date, categories }]

import { XMLParser } from 'fast-xml-parser';
import { request } from './http.mjs';
import { cleanUrl } from '../lib/text.mjs';

export function parseFeed(xml) {
  const parser = new XMLParser({ ignoreAttributes: true, cdataPropName: false, trimValues: true });
  const doc = parser.parse(xml);
  const items = doc?.rss?.channel?.item ?? [];
  return (Array.isArray(items) ? items : [items])
    .map((it) => ({
      title: String(it.title ?? '').trim(),
      url: cleanUrl(String(it.link ?? it.guid ?? '').trim()),
      date: it.pubDate ? new Date(it.pubDate).toISOString().slice(0, 10) : '',
      categories: [].concat(it.category ?? []).map((c) => String(c).toLowerCase()),
    }))
    .filter((p) => p.title && p.url);
}

export async function fetchFeed(url) {
  return parseFeed(await request(url, { as: 'text', headers: { accept: 'application/rss+xml, application/xml' } }));
}

/** Follower count from a public Medium profile page ("241 followers"). */
export async function fetchMediumFollowers(profileUrl) {
  const page = await request(profileUrl, { as: 'text', headers: { accept: 'text/html' } });
  const m = page.match(/([\d.,]+)\s*(K|M)?\s+[Ff]ollowers/);
  if (!m) throw new Error('no follower count on the profile page');
  const n = Number(m[1].replace(/,/g, '')) * (m[2] === 'K' ? 1000 : m[2] === 'M' ? 1e6 : 1);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`odd follower count "${m[0]}"`);
  return Math.round(n);
}
