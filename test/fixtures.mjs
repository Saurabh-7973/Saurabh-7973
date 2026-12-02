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
  const cache = JSON.parse(readFileSync(join(ROOT, 'data/cache.json'), 'utf8'));
  const v = (k) => cache[k]?.value;
  return {
    repos: v('github.repos'),
    contributions: v('github.contributions'),
    packages: v('pubdev.packages'),
    apps: v('play.apps'),
    developerAppIds: v('play.developer'),
    posts: v('writing.posts'),
  };
}

export const clone = (o) => JSON.parse(JSON.stringify(o));
