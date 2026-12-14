import { githubRepoApi } from '../helpers/githubApi.js';

const REQUIRED_TOPICS = ['job-seeker-ro-spider', 'peviitor-ro'];
const ACCEPT = 'application/vnd.github.mercy-preview+json';

describe('Repository Topics', () => {
  const REPO = process.env.GITHUB_REPOSITORY || 'peviitor-scrapers/senior-software-agency-srl-nodejs-scraper';

  it('must have EXACTLY the 2 required topics', async () => {
    if (!process.env.GITHUB_REPOSITORY) {
      console.log('GITHUB_REPOSITORY not set — running locally, skipping API check');
      return;
    }

    const data = await githubRepoApi(REPO, '/topics', { accept: ACCEPT });
    if (!data) return; // rate-limited anonymous call, see tests/helpers/githubApi.js
    const topics = data.names || [];

    for (const topic of REQUIRED_TOPICS) {
      expect(topics).toContain(topic);
    }
  });

  it('must NOT have extra topics', async () => {
    if (!process.env.GITHUB_REPOSITORY) {
      console.log('GITHUB_REPOSITORY not set — running locally, skipping API check');
      return;
    }

    const data = await githubRepoApi(REPO, '/topics', { accept: ACCEPT });
    if (!data) return;
    const topics = data.names || [];
    expect(topics.length).toBe(2);
  });
});
