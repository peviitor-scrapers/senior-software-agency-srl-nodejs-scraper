// GitHub REST helper for the repo-settings checks in tests/unit.
//
// The scheduled scrape runs `npm run test:unit` without GITHUB_TOKEN, so these
// calls were anonymous: 60 requests/hour per runner IP, shared with every
// other job on that runner. Once exhausted GitHub answers 403 with a
// rate-limit message, and the tests read `topics=[]` / `visibility=undefined`
// as if the repo had really lost its topics or gone private (run
// 49160422857, 2026-12-13).
//
// Now: send GITHUB_TOKEN / GH_TOKEN when present; when GitHub rate-limits an
// anonymous call, return null so the caller skips with a warning instead of
// failing on a false negative. The same rules are still enforced, with a
// token, by tests/consistency/*.test.js in the Automation Tests workflow.
import fetch from 'node-fetch';

export function isRateLimited(res) {
  if (res.status === 429) return true;
  return res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0';
}

export async function githubRepoApi(repo, apiPath = '', { accept = 'application/vnd.github+json', fetchImpl = fetch } = {}) {
  const headers = { 'User-Agent': 'job_seeker_ro_spider', Accept: accept };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetchImpl(`https://api.github.com/repos/${repo}${apiPath}`, { headers });
  if (!token && isRateLimited(res)) {
    console.warn(`SKIP: GitHub API rate limit hit for anonymous request (HTTP ${res.status}); covered by tests/consistency with a token`);
    return null;
  }
  if (!res.ok) {
    throw new Error(`GitHub API ${apiPath || '/'} answered HTTP ${res.status}`);
  }
  return res.json();
}
