// Shared fixtures: the real profile.yml plus the cached live data, so tests
// exercise exactly what ships.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../src/config.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export function config() {
  return loadConfig(join(ROOT, 'profile.yml'));
}

export function live() {
  // A frozen snapshot of live data (2 Dec 2026), so tests never depend on
  // whatever data/cache.json holds on the day the workflow runs.
  return JSON.parse(readFileSync(join(ROOT, 'test/fixtures/live.json'), 'utf8'));
}

export const clone = (o) => JSON.parse(JSON.stringify(o));
