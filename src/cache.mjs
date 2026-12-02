// Every live source goes through here. A source that fails keeps its last good
// value, so a flaky network day never blanks a section of the profile.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';

export class SourceCache {
  constructor(file) {
    this.file = file;
    this.data = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
    this.report = [];
  }

  get(key) {
    return this.data[key]?.value;
  }

  /**
   * Runs `fetcher`; on success stores and returns the value, on failure (or when
   * offline) returns the cached value. `validate` can reject a suspicious result
   * (an empty list where there used to be items, say) so it never overwrites good data.
   */
  async use(key, fetcher, { offline = false, validate } = {}) {
    if (offline) {
      this.report.push({ key, status: this.data[key] ? 'cached' : 'missing' });
      return this.get(key);
    }
    try {
      const value = await fetcher();
      if (validate) {
        const problem = validate(value, this.get(key));
        if (problem) throw new Error(problem);
      }
      this.data[key] = { value, fetchedAt: new Date().toISOString() };
      this.report.push({ key, status: 'live' });
      return value;
    } catch (err) {
      const status = this.data[key] ? 'stale' : 'missing';
      this.report.push({ key, status, error: String(err?.message ?? err).slice(0, 300) });
      return this.get(key);
    }
  }

  save() {
    const sorted = Object.fromEntries(Object.keys(this.data).sort().map((k) => [k, this.data[k]]));
    writeFileSync(this.file, `${JSON.stringify(sorted, null, 2)}\n`);
  }
}
