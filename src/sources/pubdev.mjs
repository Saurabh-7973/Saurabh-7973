// pub.dev: every package under a verified publisher, with live score data.

import { request } from './http.mjs';

const API = 'https://pub.dev/api';
const PLATFORMS = { android: 'Android', ios: 'iOS', web: 'web', macos: 'macOS', windows: 'Windows', linux: 'Linux' };

export async function fetchPublisherPackageNames(publisher) {
  const names = [];
  let url = `${API}/search?q=${encodeURIComponent(`publisher:${publisher}`)}`;
  for (let i = 0; url && i < 10; i += 1) {
    const page = await request(url);
    names.push(...(page.packages ?? []).map((p) => p.package));
    url = page.next ?? null;
  }
  return [...new Set(names)].sort();
}

export async function fetchPackage(name) {
  const [pkg, score] = await Promise.all([
    request(`${API}/packages/${encodeURIComponent(name)}`),
    request(`${API}/packages/${encodeURIComponent(name)}/score`),
  ]);
  const tags = score.tags ?? [];
  const pubspec = pkg.latest?.pubspec ?? {};
  return {
    name,
    url: `https://pub.dev/packages/${name}`,
    version: pkg.latest?.version ?? '',
    published: pkg.latest?.published ?? '',
    description: pubspec.description ?? '',
    homepage: pubspec.homepage ?? '',
    repository: pubspec.repository ?? '',
    points: score.grantedPoints ?? null,
    maxPoints: score.maxPoints ?? null,
    likes: score.likeCount ?? 0,
    downloads30: score.downloadCount30Days ?? null,
    platforms: Object.keys(PLATFORMS).filter((p) => tags.includes(`platform:${p}`)).map((p) => PLATFORMS[p]),
    license: (tags.find((t) => t.startsWith('license:') && !['license:fsf-libre', 'license:osi-approved'].includes(t)) ?? '')
      .replace('license:', '').toUpperCase(),
    isFlutter: tags.includes('sdk:flutter'),
    publisher: (tags.find((t) => t.startsWith('publisher:')) ?? '').slice('publisher:'.length),
    versions: (pkg.versions ?? []).map((v) => ({ version: v.version, published: v.published })),
  };
}

export async function fetchPublisher(publisher) {
  const names = await fetchPublisherPackageNames(publisher);
  const out = [];
  for (const name of names) out.push(await fetchPackage(name));
  return out;
}
