// Loads profile.yml and fails loudly, with the field name, when something
// required is missing — a broken edit should stop the workflow, not ship.

import { readFileSync } from 'node:fs';
import YAML from 'yaml';
import { toDay } from './lib/dates.mjs';

export function loadConfig(file) {
  const raw = readFileSync(file, 'utf8');
  let cfg;
  try {
    cfg = YAML.parse(raw, { prettyErrors: true });
  } catch (err) {
    throw new Error(`profile.yml is not valid YAML:\n${err.message}`);
  }
  validate(cfg);
  return cfg;
}

export function validate(cfg) {
  const problems = [];
  const need = (cond, msg) => { if (!cond) problems.push(msg); };
  const isStr = (v) => typeof v === 'string' && v.trim() !== '';

  need(cfg && typeof cfg === 'object', 'the file is empty');
  if (problems.length) throw new Error(problems.join('\n'));

  const p = cfg.person ?? {};
  for (const k of ['name', 'github', 'headline', 'timezone', 'email', 'website', 'location']) {
    need(isStr(p[k]), `person.${k} is required`);
  }
  if (isStr(p.headline_accent)) {
    need(p.headline.endsWith(p.headline_accent), 'person.headline_accent must be the end of person.headline');
  }
  need(Array.isArray(cfg.experience) && cfg.experience.length > 0, 'experience needs at least one role');
  (cfg.experience ?? []).forEach((r, i) => {
    need(isStr(r.company), `experience[${i}].company is required`);
    need(isStr(r.position), `experience[${i}].position is required`);
    // An unquoted "Building X: a, b" in YAML turns into a map and prints as [object Object].
    (r.highlights ?? []).forEach((h, j) => need(typeof h === 'string', `experience[${i}].highlights[${j}] is not plain text — put it in quotes (a ": " inside makes YAML read it as a map)`));
    for (const k of ['summary', 'intro']) if (r[k] != null) need(typeof r[k] === 'string', `experience[${i}].${k} must be text`);
    try {
      need(toDay(r.start), `experience[${i}].start is required`);
      if (r.end) toDay(r.end);
    } catch (err) {
      problems.push(`experience[${i}]: ${err.message}`);
    }
  });
  need(['open', 'selective', 'closed'].includes(cfg.availability?.status), 'availability.status must be open, selective or closed');
  need(isStr(cfg.play?.developer_id), 'play.developer_id is required');
  (cfg.play?.apps ?? []).forEach((a, i) => need(isStr(a.id), `play.apps[${i}].id is required`));
  (cfg.repos ?? []).forEach((r, i) => need(isStr(r.name), `repos[${i}].name is required`));
  (cfg.log ?? []).forEach((e, i) => {
    need(isStr(e.text), `log[${i}].text is required`);
    try { need(toDay(e.date), `log[${i}].date is required`); } catch (err) { problems.push(`log[${i}]: ${err.message}`); }
  });
  if (problems.length) throw new Error(`profile.yml has problems:\n  - ${problems.join('\n  - ')}`);
}
