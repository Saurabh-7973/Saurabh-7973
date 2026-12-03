// Machine-readable and recruiter-facing documents, generated from the same
// model as the README so they can never drift apart again.

import { plain, squash, dots } from '../lib/text.mjs';
import { monthYear, longDay } from '../lib/dates.mjs';

// Jobs newest first, then side work (side: true), as on the README.
const jobsFirst = (roles) => [...roles.filter((r) => !r.side), ...roles.filter((r) => r.side)];

const RAW = (user) => `https://raw.githubusercontent.com/${user}/${user}/main`;

// ── resume.json (JSON Resume 1.0.0) ─────────────────────────────────────────

export function renderResume(m) {
  const p = m.person;
  const profiles = p.links
    .filter((l) => l.network)
    .map((l) => ({ network: l.network, username: l.username ?? '', url: l.url }));
  profiles.unshift({ network: 'GitHub', username: p.github, url: `https://github.com/${p.github}` });

  const resume = {
    $schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
    basics: {
      name: p.name,
      label: `${p.headline.replace(/\.$/, '')} — Flutter and React Native`,
      email: p.email,
      url: p.website,
      summary: plain(m.intro),
      location: { city: p.city, region: p.region, countryCode: p.country_code },
      profiles,
    },
    work: m.roles.map((r) => {
      const app = m.workApps.find((w) => w.role === r.company);
      const highlights = [...(r.highlights ?? [])];
      if (app?.installs) highlights.push(`${app.name}: ${app.installs} installs${app.rating ? `, ${app.rating}★` : ''} on Google Play`);
      return clean({
        name: r.company,
        position: r.position,
        url: r.url,
        location: r.location,
        startDate: r.start.slice(0, 7),
        endDate: r.current ? undefined : r.end?.slice(0, 7),
        summary: plain(r.summary ?? ''),
        highlights,
      });
    }),
    education: (m.education ?? []).map((e) => clean({
      institution: e.institution,
      area: e.area,
      studyType: e.study_type,
      endDate: e.end ? String(e.end) : undefined,
      score: e.score,
    })),
    awards: (m.awards ?? []).map((a) => clean({ title: a.title, awarder: a.awarder, date: a.date ? String(a.date) : undefined })),
    projects: [
      ...m.apps.map((a) => clean({
        name: a.name,
        description: a.tagline,
        highlights: [
          a.installsShown && a.installs ? `${a.installs} installs on Google Play` : 'Live on Google Play',
          ...a.proof,
        ],
        keywords: a.stack,
        url: a.url,
        roles: ['Sole developer: design, build, release, support'],
        type: 'application',
      })),
      ...m.packages.map((pk) => clean({
        name: pk.name,
        description: dots([pk.title, pk.blurb], ' '),
        highlights: [
          pk.version ? `v${pk.version} on pub.dev` : '',
          pk.points !== null ? `${pk.points}/${pk.maxPoints} pub points` : '',
          pk.platforms.length ? `Supports ${pk.platforms.join(', ')}` : '',
          ...pk.worthReading.map((w) => plain(w)),
        ].filter(Boolean),
        keywords: ['Flutter', 'Dart', 'Supabase'],
        url: pk.url,
        roles: ['Author and maintainer'],
        type: 'library',
      })),
      ...m.repos
        .filter((r) => !m.packages.some((pk) => pk.name === r.name) && !m.apps.some((a) => a.source === r.url))
        .map((r) => clean({
          name: r.title,
          description: r.why,
          keywords: r.stack,
          url: r.url,
          roles: ['Author'],
          type: 'source code',
        })),
    ],
    publications: [
      ...m.writing.feedPosts.slice(0, 10),
      ...m.writing.featured.filter((x) => !m.writing.feedPosts.some((f) => f.url === x.url)),
    ].map((post) => ({ name: post.title, publisher: 'Medium', releaseDate: post.date, url: post.url })),
    skills: m.skills.map((s) => ({ name: s.name, keywords: s.keywords })),
    languages: p.languages ?? [],
    meta: {
      canonical: `${RAW(p.github)}/resume.json`,
      version: 'v1.0.0',
      lastModified: `${m.today}T00:00:00+05:30`,
    },
  };
  return `${JSON.stringify(resume, null, 2)}\n`;
}

function clean(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0)));
}

// ── llms.txt ────────────────────────────────────────────────────────────────

export function renderLlms(m) {
  const p = m.person;
  const out = [];
  out.push(`# ${p.name}`, '');
  out.push(`> ${plain(m.intro)}`, '');
  out.push(`Also written as ${p.legal_name}. GitHub: ${p.github}. Based in ${p.location} (${p.timezone}). Contact: ${p.email}. Site: ${p.website}.`, '');
  out.push(`Facts as of ${longDay(m.today)}, rebuilt daily from live sources.`, '');
  if (m.availability.text) out.push(`Availability: ${m.availability.text}`, '');

  out.push('## Experience', '');
  for (const r of jobsFirst(m.roles)) {
    const app = m.workApps.find((w) => w.role === r.company);
    const appBit = app?.installs ? ` ${app.name} has ${app.installs} installs on Google Play${app.rating ? ` (${app.rating}★)` : ''}.` : '';
    const summary = plain(r.summary ?? '');
    out.push(`- ${r.position}, ${r.company} (${r.period})${summary ? `: ${summary}` : ''}${appBit}`);
    for (const h of r.highlights ?? []) out.push(`  - ${plain(h)}`);
  }
  out.push('');
  if (m.experienceYears) out.push(`${m.experienceYears}+ years of professional Flutter work, all of it on broking and investing apps.`, '');
  if ((m.education ?? []).length || (m.awards ?? []).length) {
    out.push('## Education', '');
    for (const e of m.education ?? []) out.push(`- ${dots([`${e.degree}${e.area ? ` (${e.area})` : ''}`, e.institution, e.end ? String(e.end) : '', e.score], ', ')}`);
    for (const a of m.awards ?? []) out.push(`- Award: ${a.title}${a.awarder ? ` (${a.awarder})` : ''}`);
    out.push('');
  }

  out.push('## Apps on Google Play (sole developer)', '');
  for (const a of m.apps) {
    const signals = dots([a.installsShown && a.installs ? `${a.installs} installs` : '', ...a.proof], '; ');
    out.push(`- [${a.name}](${a.url}): ${a.tagline}${signals ? ` (${signals})` : ''}${a.detail ? ` ${a.detail}.` : ''} Built with ${a.stack.join(', ') || 'Flutter'}.${a.source ? ` Source: ${a.source}` : ''}`);
  }
  for (const u of m.upcoming) out.push(`- ${u.name} (${u.status}): ${u.tagline}. ${u.url ?? ''}`.trim());
  out.push('');

  if (m.packages.length) {
    out.push('## Open source on pub.dev', '');
    for (const pk of m.packages) {
      out.push(`- [${pk.name}](${pk.url}): ${dots([pk.title, pk.blurb], ' ')} ${dots([pk.version ? `v${pk.version}` : '', pk.points !== null ? `${pk.points}/${pk.maxPoints} pub points` : '', pk.platforms.join(', ')], '; ')}. Source: ${pk.source}`);
    }
    out.push('');
  }

  out.push('## Code worth reading', '');
  for (const r of m.repos) out.push(`- [${r.title}](${r.url}): ${r.why} Stack: ${r.stack.join(', ')}.`);
  out.push('');

  out.push('## Skills', '');
  for (const s of m.skills) out.push(`- ${s.name}: ${s.keywords.join(', ')}`);
  out.push('');

  out.push('## Writing', '');
  for (const post of m.writing.selected) out.push(`- [${post.title}](${post.url}) (${monthYear(post.date)})`);
  for (const t of m.writing.talks) out.push(`- Talk: [${t.title}](${t.url}) (${monthYear(t.date)})`);
  out.push('');

  out.push('## Machine-readable', '');
  out.push(`- [resume.pdf](https://github.com/${p.github}/${p.github}/blob/main/resume.pdf): one-page résumé, rebuilt daily`);
  out.push(`- [resume.json](${RAW(p.github)}/resume.json): JSON Resume 1.0.0`);
  out.push(`- [RECRUITERS.md](https://github.com/${p.github}/${p.github}/blob/main/RECRUITERS.md): one-page brief`);
  out.push(`- [profile.yml](https://github.com/${p.github}/${p.github}/blob/main/profile.yml): the source all of this is built from`);
  out.push('');
  return out.join('\n');
}

// ── RECRUITERS.md ───────────────────────────────────────────────────────────

export function renderRecruiters(m) {
  const p = m.person;
  const cur = m.current;
  const bigul = m.workApps[0];
  const lines = [];
  lines.push(`# ${p.name} — recruiter brief`, '');
  lines.push(`<sub>Generated from [profile.yml](./profile.yml) and live data on ${longDay(m.today)}. One-page PDF: [resume.pdf](./resume.pdf) · machine-readable: [resume.json](./resume.json) · [llms.txt](./llms.txt)</sub>`, '');
  lines.push(`**TL;DR** — ${m.intro}`, '');
  lines.push('| | |', '|:--|:--|');
  lines.push(`| **Role now** | ${cur ? `${cur.position}, ${cur.company}${cur.product ? ` (${cur.product})` : ''}` : '—'} |`);
  lines.push(`| **Based in** | ${p.location} · IST (UTC+5:30) |`);
  lines.push(`| **Primary stack** | Flutter, Dart, Riverpod, MobX · React Native, TypeScript |`);
  lines.push(`| **Domain** | Stock broking and investing apps: order entry, positions, alerts, option chains, mutual-fund returns |`);
  if (bigul?.installs) lines.push(`| **Scale** | ${bigul.name}: ${bigul.installs} installs${bigul.rating ? `, ${bigul.rating}★` : ''} on Google Play |`);
  lines.push(`| **Shipped solo** | ${m.counts.apps} ${m.vars.apps_noun} on Google Play, ${m.counts.packages} ${m.vars.packages_noun} on pub.dev |`);
  if (m.experienceYears) lines.push(`| **Experience** | ${m.experienceYears}+ years of professional Flutter, all on broking and investing apps |`);
  if (m.education?.length) lines.push(`| **Education** | ${m.education.map((e) => `${e.degree}, ${e.institution} (${e.end})`).join(' · ')} |`);
  if (m.availability.text) lines.push(`| **Availability** | ${m.availability.text} |`);
  lines.push(`| **Contact** | [${p.email}](mailto:${p.email}) · [LinkedIn](${p.links.find((l) => l.label === 'LinkedIn')?.url ?? ''}) · [${p.website.replace('https://', '')}](${p.website}) |`);
  lines.push('');
  lines.push('## Experience', '');
  for (const r of jobsFirst(m.roles)) {
    lines.push(`**${r.position}** · ${r.company} · ${r.period}${r.location ? ` · ${r.location}` : ''}  `);
    lines.push(`${plain(r.summary ?? '')}`);
    for (const h of r.highlights ?? []) lines.push(`- ${h}`);
    lines.push('');
  }
  if ((m.education ?? []).length || (m.awards ?? []).length) {
    lines.push('## Education', '');
    for (const e of m.education ?? []) lines.push(`- **${e.degree}**${e.area ? ` (${e.area})` : ''} · ${dots([e.institution, e.end ? String(e.end) : '', e.score])}`);
    for (const a of m.awards ?? []) lines.push(`- ${a.title}${a.awarder ? ` · ${a.awarder}` : ''}`);
    lines.push('');
  }
  lines.push('## Proof of work', '');
  for (const a of m.apps) lines.push(`- **[${a.name}](${a.url})** — ${a.tagline} ${dots([a.installsShown && a.installs ? `${a.installs} installs` : 'live on Google Play', ...a.proof], ' · ')}`);
  for (const pk of m.packages) lines.push(`- **[${pk.name}](${pk.url})** — ${pk.title} ${dots([pk.version ? `v${pk.version}` : '', pk.points !== null ? `${pk.points}/${pk.maxPoints} pub points` : ''], ' · ')}`);
  for (const r of m.repos.filter((x) => !m.packages.some((pk) => pk.name === x.name))) lines.push(`- **[${r.title}](${r.url})** — ${r.why}`);
  lines.push('');
  lines.push('## Skills', '');
  for (const s of m.skills) lines.push(`- **${s.name}:** ${s.keywords.join(', ')}`);
  lines.push('');
  return lines.join('\n');
}

export { squash };
