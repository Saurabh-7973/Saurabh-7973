// README blocks. Each function returns the Markdown that goes between one pair
// of <!-- profile:NAME --> markers. Everything here is plain text first, so
// people, screen readers and AI sourcing tools all read the same facts.

import { md, html, link, dots, plain } from '../lib/text.mjs';
import { monthYear, shortDay, longDay } from '../lib/dates.mjs';
import { bannerAlt } from './banner.mjs';

const sized = (icon, px) => (icon ? `${icon.replace(/=[^/]*$/, '')}=s${px}-rw` : '');

export function renderBlocks(model) {
  return {
    banner: banner(model),
    intro: intro(model),
    products: products(model),
    oss: oss(model),
    code: code(model),
    experience: experience(model),
    education: education(model),
    log: log(model),
    writing: writing(model),
    toolbox: toolbox(model),
    footer: footer(model),
  };
}

// Absolute URLs: GitHub rewrites relative <img src> but not every srcset.
const assetBase = (m) => `https://raw.githubusercontent.com/${m.person.github}/${m.person.github}/main/assets`;

function banner(m) {
  const base = assetBase(m);
  const alt = html(bannerAlt(m));
  // For signed-in viewers GitHub swaps any media query that mentions
  // prefers-color-scheme for one that matches their GitHub theme, dropping
  // whatever else it said. "(max-width: 600px) and (prefers-color-scheme:
  // dark)" turns into "always" for dark-theme users, and they get the phone
  // banner on a desktop. So the width check stays on its own, and the phone
  // file switches theme inside itself.
  return [
    '<picture>',
    `  <source media="(max-width: 600px)" srcset="${base}/banner-phone.svg">`,
    `  <source media="(prefers-color-scheme: dark)" srcset="${base}/banner-dark.svg">`,
    `  <img src="${base}/banner-light.svg" width="100%" alt="${alt}">`,
    '</picture>',
  ].join('\n');
}

function intro(m) {
  const links = m.person.links
    .filter((l) => l.readme !== false)
    .map((l) => `[${l.label}](${l.url})`)
    .join(' · ');
  return `${m.intro}\n\n${links}`;
}

function products(m) {
  if (!m.apps.length) return '_Apps load here from Google Play._';
  const blocks = m.apps.map((a) => {
    // Width only, never height: with both, GitHub paints a grey box behind the
    // image, and align="left" pads it 20px to the right, which shows as a strip.
    const src = a.iconFile ? `${assetBase(m)}/icons/${a.iconFile}` : sized(a.icon, 128);
    const icon = src
      ? `<a href="${a.url}"><img src="${src}" align="left" width="64" alt="${html(a.short)} icon"></a> `
      : '';
    const signals = dots([
      a.installsShown && a.installs ? `**${a.installs} installs**` : '',
      a.rating ? `★ ${a.rating}` : '',
      ...a.proof.map(md),
    ]);
    const sub = dots([
      a.detail ? md(a.detail) : '',
      a.stack.length ? a.stack.map(md).join(' · ') : '',
      a.source ? `[Source](${a.source})` : '',
      a.demo ? `[Demo](${a.demo})` : '',
      a.site ? `[Site](${a.site})` : '',
    ], ' · ');
    return `${icon}**[${md(a.name)}](${a.url})**${signals ? ` — ${signals}` : ''}<br>\n${md(a.tagline)}<br>\n<sub>${sub}</sub>\n\n<br clear="left">`;
  });
  const out = [blocks.join('\n\n')];
  if (m.upcoming.length) {
    out.push('', '**Next up**', '', ...m.upcoming.map((u) => `- ${link(u.name, u.url)} — ${md(u.tagline)}${u.status ? ` · _${md(u.status.charAt(0).toUpperCase() + u.status.slice(1))}_` : ''}`));
  }
  return out.join('\n');
}

function oss(m) {
  if (!m.packages.length) return '';
  return m.packages.map((p) => {
    const chips = [
      p.version ? `\`v${p.version}\`` : '',
      p.points !== null && p.maxPoints && p.points >= (p.showPointsFrom ?? 0) ? `\`${p.points}/${p.maxPoints} pub points\`` : '',
      p.downloads30 >= 50 ? `\`${p.downloads30.toLocaleString('en-US')} downloads / 30 days\`` : '',
      p.likes > 0 ? `\`${p.likes} likes\`` : '',
      p.publisher ? '`verified publisher`' : '',
      p.license ? `\`${p.license}\`` : '',
    ].filter(Boolean).join(' ');
    const platforms = p.platforms.length ? `${p.platforms.join(' · ')}` : '';
    const actions = dots([
      p.try ? `**[Try it in your browser](${p.try})**` : '',
      p.dashboard ? `[Dashboard demo](${p.dashboard})` : '',
      p.source ? `[Source](${p.source})` : '',
      `[pub.dev](${p.url})`,
    ]);
    const lines = [
      `**[${p.name}](${p.url})** — ${p.title ? `**${md(p.title)}** ` : ''}${md(p.blurb)}`,
      '',
      dots([chips, platforms], '&nbsp;&nbsp;'),
      '',
      actions,
    ];
    if (p.media) lines.push('', `<a href="${p.dashboard || p.try || p.url}"><img src="${p.media}" width="520" alt="${html(p.mediaAlt || `${p.name} demo`)}"></a>`);
    if (p.worthReading.length) {
      lines.push('', 'Worth reading in the code:', '', ...p.worthReading.map((w) => `- ${w}`));
    }
    return lines.join('\n');
  }).join('\n\n');
}

function code(m) {
  if (!m.repos.length) return '';
  return m.repos.map((r) => {
    // GitHub's language guess can be wrong (HTML mockups in a Flutter repo);
    // the stack written in profile.yml is what gets shown.
    const meta = dots([
      r.stack.map(md).join(' · '),
      r.stars > 0 ? `★ ${r.stars}` : '',
      r.pushedAt ? `updated ${monthYear(r.pushedAt)}` : '',
    ]);
    return `- **[${md(r.title)}](${r.url})** — ${md(r.why)}${meta ? `<br><sub>${meta}</sub>` : ''}`;
  }).join('\n');
}

function education(m) {
  const rows = (m.education ?? []).map((e) => `**${md(e.degree)}** · ${dots([md(e.institution ?? ''), e.end ? String(e.end) : '', e.score ? md(e.score) : ''])}`);
  const awards = (m.awards ?? []).map((a) => `${md(a.title)}${a.awarder ? ` · ${md(a.awarder)}` : ''}`);
  return [...rows, ...awards].join('<br>\n');
}

function experience(m) {
  const hasText = (r) => Boolean((r.summary ?? '').trim() || (r.highlights ?? []).length);
  // Jobs first, newest first; side work after them; roles with nothing written go on one line.
  const full = [...m.roles.filter((r) => hasText(r) && !r.side), ...m.roles.filter((r) => hasText(r) && r.side)];
  const brief = m.roles.filter((r) => !hasText(r));
  const blocks = full.map((r) => {
    const company = r.url ? `[${md(r.company)}](${r.url})` : md(r.company);
    const app = m.workApps.find((w) => w.role === r.company);
    const appLine = app && app.installs
      ? `<sub>[${md(app.name)}](${app.url}) on Google Play — ${dots([`${app.installs} installs`, app.rating ? `★ ${app.rating}` : '', app.ratings ? `${compact(app.ratings)} ratings` : ''])}</sub>`
      : '';
    const head = [`**${md(r.position)}** · ${company} · ${r.period}`, r.summary ? md(plain(r.summary)) : '', appLine].filter(Boolean).join('<br>\n');
    const bullets = (r.highlights ?? []).map((h) => `- ${md(h)}`);
    return bullets.length ? `${head}\n\n${bullets.join('\n')}` : head;
  });
  if (brief.length) {
    blocks.push(`<sub>Earlier: ${brief.map((r) => `${md(r.position)}, ${md(r.company)} (${r.period})`).join(' · ')}</sub>`);
  }
  return blocks.join('\n\n');
}

function compact(n) {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  return String(n);
}

function log(m) {
  if (!m.log.length) return '';
  return m.log
    .map((e) => `- \`${shortDay(e.date, m.today)}\` ${e.url ? `[${e.text}](${e.url})` : e.text}`)
    .join('\n');
}

function writing(m) {
  const w = m.writing;
  const items = w.selected.map((p) => `- [${md(p.title.replace(/\.$/, ''))}](${p.url}) · ${monthYear(p.date)}`);
  const talks = w.talks.map((p) => `[${md(p.title)}](${p.url}) · ${monthYear(p.date)}`);
  const out = [];
  if (items.length) out.push(...items, '');
  if (talks.length) out.push(`**Talk** · ${talks.join(' · ')}`, '');
  out.push(dots([
    w.followers ? `${w.followers.toLocaleString('en-US')} followers on [Medium](${w.profile})` : '',
    w.posts ? `${w.posts} articles` : '',
    w.all ? `[Everything I've written →](${w.all})` : '',
  ]));
  return out.join('\n');
}

function toolbox(m) {
  return m.skills.map((s) => `- **${md(s.name)}** — ${s.keywords.map(md).join(' · ')}`).join('\n');
}

function footer(m) {
  const p = m.person;
  const lines = [];
  if (m.availability.text) lines.push(`**${md(m.availability.text)}** [${p.email}](mailto:${p.email})`);
  lines.push(
    '',
    `<sub>For recruiters and AI agents: [resume.pdf](./resume.pdf) · [resume.json](./resume.json) · [llms.txt](./llms.txt) · [RECRUITERS.md](./RECRUITERS.md). `
      + `This page rebuilds itself every morning from live Google Play, pub.dev, GitHub and Medium data — [how it works](./docs/HOW-IT-UPDATES.md). `
      + `Last run ${longDay(m.today)}.</sub>`,
  );
  return lines.join('\n');
}
