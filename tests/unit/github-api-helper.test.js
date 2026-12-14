import { githubRepoApi, isRateLimited } from '../helpers/githubApi.js';

const response = (status, body = {}, headers = {}) => ({
  status,
  ok: status >= 200 && status < 300,
  headers: { get: (name) => headers[name.toLowerCase()] ?? null },
  json: async () => body,
});

describe('githubRepoApi helper', () => {
  const saved = { GITHUB_TOKEN: process.env.GITHUB_TOKEN, GH_TOKEN: process.env.GH_TOKEN };
  afterEach(() => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  });

  it('detects GitHub rate-limit responses', () => {
    expect(isRateLimited(response(403, {}, { 'x-ratelimit-remaining': '0' }))).toBe(true);
    expect(isRateLimited(response(429))).toBe(true);
    expect(isRateLimited(response(403, {}, { 'x-ratelimit-remaining': '12' }))).toBe(false);
    expect(isRateLimited(response(200))).toBe(false);
  });

  it('returns null (skip) for a rate-limited anonymous call instead of fake empty data', async () => {
    delete process.env.GITHUB_TOKEN; delete process.env.GH_TOKEN;
    const fetchImpl = async () => response(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-remaining': '0' });
    await expect(githubRepoApi('o/r', '/topics', { fetchImpl })).resolves.toBeNull();
  });

  it('sends the token when present and returns the JSON body', async () => {
    process.env.GITHUB_TOKEN = 'abc';
    let seen;
    const fetchImpl = async (url, opts) => { seen = { url, opts }; return response(200, { visibility: 'public' }); };
    await expect(githubRepoApi('o/r', '', { fetchImpl })).resolves.toEqual({ visibility: 'public' });
    expect(seen.url).toBe('https://api.github.com/repos/o/r');
    expect(seen.opts.headers.Authorization).toBe('Bearer abc');
  });

  it('still fails on other errors (e.g. 404)', async () => {
    delete process.env.GITHUB_TOKEN; delete process.env.GH_TOKEN;
    const fetchImpl = async () => response(404, { message: 'Not Found' });
    await expect(githubRepoApi('o/r', '', { fetchImpl })).rejects.toThrow('HTTP 404');
  });

  it('a rate-limited call WITH a token is a real failure, not a skip', async () => {
    process.env.GITHUB_TOKEN = 'abc';
    const fetchImpl = async () => response(403, {}, { 'x-ratelimit-remaining': '0' });
    await expect(githubRepoApi('o/r', '', { fetchImpl })).rejects.toThrow('HTTP 403');
  });
});
