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

