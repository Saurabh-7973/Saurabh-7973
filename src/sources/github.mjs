// GitHub: public repositories and the contribution calendar.
// Uses the workflow's GITHUB_TOKEN; both calls only read public data.

import { request } from './http.mjs';

const API = 'https://api.github.com';

function headers(token) {
  return {
    accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  };
}

/** Public, owned repositories with the fields the profile uses. */
export async function fetchRepos(user, token) {
  const out = [];
  for (let page = 1; page <= 5; page += 1) {
    const batch = await request(
      `${API}/users/${encodeURIComponent(user)}/repos?type=owner&sort=pushed&per_page=100&page=${page}`,
      { headers: headers(token) },
    );
    out.push(...batch);
    if (batch.length < 100) break;
  }
  return out
    .filter((r) => !r.private)
    .map((r) => ({
      name: r.name,
      description: r.description ?? '',
      url: r.html_url,
      homepage: r.homepage || '',
      language: r.language || '',
      stars: r.stargazers_count ?? 0,
      forks: r.forks_count ?? 0,
      topics: r.topics ?? [],
      fork: Boolean(r.fork),
      archived: Boolean(r.archived),
      createdAt: r.created_at,
      pushedAt: r.pushed_at,
      license: r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : '',
    }));
}

/**
 * The contribution calendar shown on the profile (it counts private work when
 * "Private contributions" is switched on in profile settings).
 * Returns { total, days: [[YYYY-MM-DD, count], ...] }.
 */
export async function fetchContributions(user, token) {
  if (!token) throw new Error('GITHUB_TOKEN is not set; GraphQL needs a token');
  const query = `query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
      }
    }
  }`;
  const res = await request(`${API}/graphql`, {
    method: 'POST',
    headers: { ...headers(token), 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables: { login: user } }),
  });
  if (res.errors?.length) throw new Error(`GraphQL: ${res.errors.map((e) => e.message).join('; ')}`);
  const cal = res.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal) throw new Error('GraphQL returned no contribution calendar');
  const days = cal.weeks.flatMap((w) => w.contributionDays.map((d) => [d.date, d.contributionCount]));
  return { total: cal.totalContributions, days };
}
