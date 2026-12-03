// fetch() with a timeout, a couple of retries and a clear error message.

const UA = 'Saurabh-7973-profile-builder (+https://github.com/Saurabh-7973/Saurabh-7973)';

export async function request(url, { headers = {}, method = 'GET', body, timeoutMs = 20_000, retries = 2, as = 'json' } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method,
        body,
        headers: { 'user-agent': UA, accept: as === 'json' ? 'application/json' : '*/*', ...headers },
        signal: ctrl.signal,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        const err = new Error(`${method} ${url} -> HTTP ${res.status} ${text.slice(0, 160)}`);
        err.status = res.status;
        // 4xx (other than rate limits) will not get better on retry.
        if (res.status < 500 && res.status !== 429) throw Object.assign(err, { final: true });
        throw err;
      }
      if (as === 'buffer') return Buffer.from(await res.arrayBuffer());
      return as === 'json' ? await res.json() : await res.text();
    } catch (err) {
      lastError = err.name === 'AbortError' ? new Error(`${method} ${url} timed out after ${timeoutMs} ms`) : err;
      if (err.final) break;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}
