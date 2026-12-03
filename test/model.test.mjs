import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildModel, buildRoles, fillVars, buildContributions, parseLooseDate } from '../src/model.mjs';
import { compactInstalls, numberWords } from '../src/lib/text.mjs';
import { config, live, clone } from './fixtures.mjs';

const TODAY = '2026-12-02';

test('a role dated in the future stays hidden until its first day', () => {
  const cfg = config();
  const before = buildRoles(cfg.experience, '2027-02-07').map((r) => r.company);
  const after = buildRoles(cfg.experience, '2027-02-08').map((r) => r.company);
  assert.ok(!before.includes('PPFAS Mutual Fund'));
  assert.equal(after[0], 'PPFAS Mutual Fund');
});

test('the intro follows the current role and switches on joining day', () => {
  const cfg = config();
  const now = buildModel(cfg, live(), TODAY);
  assert.match(now.intro, /For three years I've built \*\*Bigul\*\*/);
  assert.match(now.intro, /500K\+ installs/);
  const later = buildModel(cfg, live(), '2027-02-08');
  assert.match(later.intro, /PPFAS/);
  assert.equal(later.current.company, 'PPFAS Mutual Fund');
  const bonanza = later.roles.find((r) => r.company === 'Bonanza Portfolio Ltd');
  assert.equal(bonanza.current, false);
  assert.equal(bonanza.period, 'Aug 2025 – Feb 2027');
});

test('side work is listed but never becomes the current job, and its placeholders fill', () => {
  const gap = buildModel(config(), live(), '2027-02-06'); // Bonanza over, PPFAS not started
  assert.notEqual(gap.current.company, 'saurabhupadhyay.in');
  const side = buildModel(config(), live(), TODAY).roles.find((r) => r.side);
  assert.ok(side, 'no side role');
  assert.match(side.highlights[0], /^Shipped three Android apps .*\(Snapdrop, Sanatan Guide and Sahaj\)/);
  assert.ok(side.highlights.every((h) => !h.includes('{{')));
});

test('banner tile switches to past tense once the linked role ends', () => {
  const later = buildModel(config(), live(), '2027-03-01');
  assert.equal(later.tiles[0].sub, 'a trading app I built');
});

test('a missing number takes its parenthetical with it instead of leaking {{...}}', () => {
  const data = live();
  delete data.apps['com.bigul.invest'];
  const m = buildModel(config(), data, TODAY);
  assert.doesNotMatch(m.intro, /\{\{/);
  assert.doesNotMatch(m.intro, /\(\s*installs/);
  assert.ok(!m.tiles.some((t) => t.value.includes('{{')));
});

test('install counts under the threshold are hidden, not shown as "100+"', () => {
  const m = buildModel(config(), live(), TODAY);
  const snap = m.apps.find((a) => a.id === 'in.getsnapdrop.app');
  const sahaj = m.apps.find((a) => a.id === 'com.saurabh7973.sahaj');
  assert.equal(snap.installs, '1K+');
  assert.equal(snap.installsShown, true);
  assert.equal(sahaj.installsShown, false);
});

test('an upcoming app moves into the shipped list once Google Play lists it', () => {
  const data = live();
  data.developerAppIds = [...data.developerAppIds, 'com.saurabh7973.criminallaws'];
  data.apps['com.saurabh7973.criminallaws'] = {
    id: 'com.saurabh7973.criminallaws', title: 'Dhara Kosh', installs: '10+', minInstalls: 10, updated: '2026-12-20',
    url: 'https://play.google.com/store/apps/details?id=com.saurabh7973.criminallaws', icon: '',
  };
  const m = buildModel(config(), data, '2026-12-21');
  assert.ok(m.apps.some((a) => a.name === 'Dhara Kosh'));
  assert.ok(!m.upcoming.some((u) => u.name === 'Dhara Kosh'));
  assert.equal(m.counts.apps, 4);
  assert.match(m.intro, /four Android apps/);
});

test('a brand-new app on the developer page appears without touching profile.yml', () => {
  const data = live();
  data.developerAppIds = [...data.developerAppIds, 'com.saurabh7973.newthing'];
  data.apps['com.saurabh7973.newthing'] = {
    id: 'com.saurabh7973.newthing', title: 'New Thing', summary: 'Does a new thing.', installs: '5+', minInstalls: 5,
    updated: '2027-01-10', url: 'https://play.google.com/store/apps/details?id=com.saurabh7973.newthing', icon: '',
  };
  const m = buildModel(config(), data, '2027-01-11');
  const app = m.apps.find((a) => a.id === 'com.saurabh7973.newthing');
  assert.ok(app);
  assert.equal(app.name, 'New Thing');
  assert.equal(app.tagline, 'Does a new thing.');
  assert.equal(app.auto, true);
});

test('an app removed from Google Play drops out', () => {
  const data = live();
  data.developerAppIds = data.developerAppIds.filter((id) => id !== 'com.saurabh7973.sahaj');
  delete data.apps['com.saurabh7973.sahaj'];
  const m = buildModel(config(), data, TODAY);
  assert.ok(!m.apps.some((a) => a.id === 'com.saurabh7973.sahaj'));
});

test('a repo that went private (or was renamed) is not linked', () => {
  const data = live();
  data.repos = data.repos.filter((r) => r.name !== 'algo-trader');
  const m = buildModel(config(), data, TODAY);
  assert.ok(!m.repos.some((r) => r.name === 'algo-trader'));
});

test('new packages under the publisher are picked up automatically', () => {
  const data = live();
  data.packages = [...clone(data.packages), { name: 'second_pkg', version: '1.0.0', published: '2026-12-01T00:00:00Z', points: 160, maxPoints: 160, likes: 3, downloads30: 10, platforms: ['Android'], license: 'MIT', versions: [{ version: '1.0.0', published: '2026-12-01T00:00:00Z' }] }];
  const m = buildModel(config(), data, TODAY);
  assert.equal(m.counts.packages, 2);
  assert.equal(m.vars.packages_noun, 'packages');
  assert.ok(m.log.some((e) => e.text.includes('second_pkg')));
});

test('shipping log is newest first, capped at six and inside the window', () => {
  const m = buildModel(config(), live(), TODAY);
  assert.ok(m.log.length <= 6);
  const dates = m.log.map((e) => e.date);
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.ok(dates.every((d) => d <= TODAY));
});

test('off-topic posts never show; featured posts are always listed', () => {
  const m = buildModel(config(), live(), TODAY);
  assert.ok(!m.writing.selected.some((p) => p.url.includes('switching-from-my-first-real-job')));
  assert.ok(m.writing.selected.some((p) => p.featured));
  assert.ok(!m.writing.selected.some((p) => /happy-are-you|a-loss-is-a-loss|social-media/.test(p.url)));
});

test('contribution chart skips a quiet start and says so', () => {
  const c = buildContributions(live().contributions);
  assert.equal(c.total, 1856);
  assert.match(c.windowLabel, /^SINCE /);
  assert.equal(c.cumulative.at(-1)[1], 1856);
});

test('helpers', () => {
  assert.equal(compactInstalls('500,000+', 500000), '500K+');
  assert.equal(compactInstalls('1,000+'), '1K+');
  assert.equal(compactInstalls('10,000,000+'), '10M+');
  assert.equal(numberWords(3), 'three');
  assert.equal(numberWords(14), '14');
  assert.equal(fillVars('{{apps}} and {{nope}}', { apps: '3' }, {}), '3 and {{nope}}');
  assert.equal(parseLooseDate('Oct 5, 2026'), '2026-10-05');
  assert.equal(parseLooseDate('Sept 5, 2026'), '2026-09-05');
  assert.equal(parseLooseDate('whenever'), '');
});
