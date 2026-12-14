import { githubRepoApi } from '../helpers/githubApi.js';

describe('Repository Visibility', () => {
  const REPO = process.env.GITHUB_REPOSITORY || 'peviitor-scrapers/senior-software-agency-srl-nodejs-scraper';

  it('must be PUBLIC (not private)', async () => {
    if (!process.env.GITHUB_REPOSITORY) {
      console.log('GITHUB_REPOSITORY not set — running locally, skipping API check');
      return;
    }

    const data = await githubRepoApi(REPO);
    if (!data) return; // rate-limited anonymous call, see tests/helpers/githubApi.js
    expect(data.visibility).toBe('public');
  });
});
