import { jest } from '@jest/globals';

const HTML_FIXTURE = `<!DOCTYPE html>
<html><body>
<div class="e-n-tabs-heading" role="tablist">
  <button class="e-n-tab-title" data-tab-index="1" role="tab"><span class="e-n-tab-title-text">
    Consultant Implementare XRP   </span></button>
  <button class="e-n-tab-title" data-tab-index="2" role="tab"><span class="e-n-tab-title-text">
    Account Manager   </span></button>
</div>
<div class="e-n-tabs-content">
<div id="e-n-tab-content-1" role="tabpanel" data-tab-index="1" class="e-con-full">
  <img decoding="async" alt="Job Consultant Implementare XRP" src="data:image/svg+xml,%3Csvg%3E%3C/svg%3E" data-lazy-src="https://cdn.net/job-consultant-implementare-xrp.jpg">
  <div class="elementor-widget-text-editor">
    <p><strong>Departament:</strong> Implementare &amp; Suport<br><strong>Locatii:</strong> Bucuresti <br><strong>Tip:</strong> Full-time</p>
  </div>
  <a href="/cariere/consultant-implementare-xrp-senior/" class="elementor-button"><span class="elementor-button-text">Vezi detalii</span></a>
</div>
<div id="e-n-tab-content-2" role="tabpanel" data-tab-index="2" class="e-con-full">
  <img decoding="async" alt="Job Account Manager" src="data:image/svg+xml,%3Csvg%3E%3C/svg%3E" data-lazy-src="https://cdn.net/job-sales-account-manager_1.jpg">
  <div class="elementor-widget-text-editor">
    <p><strong>Departament:</strong> Vanzari<br><strong>Locatii:</strong> Cluj <br><strong>Tip:</strong> Full-time</p>
  </div>
  <a href="https://seniorsoftware.ro/cariere/account-manager/" class="elementor-button"><span class="elementor-button-text">Vezi detalii</span></a>
</div>
</div>
</body></html>`;

describe('index.js Component Tests', () => {
  let index;

  beforeAll(async () => {
    jest.unstable_mockModule('node-fetch', () => ({
      default: jest.fn()
    }));
    index = await import('../../index.js');
  });

  describe('parseJobsFromHTML', () => {
    it('should parse jobs from HTML fixture', () => {
      const jobs = index.parseJobsFromHTML(HTML_FIXTURE);
      expect(jobs.length).toBe(2);
    });

    it('should extract job titles from the tab titles', () => {
      const jobs = index.parseJobsFromHTML(HTML_FIXTURE);
      expect(jobs[0].title).toContain('Consultant Implementare');
      expect(jobs[1].title).toContain('Account');
    });

    it('should extract URLs from Vezi detalii links', () => {
      const jobs = index.parseJobsFromHTML(HTML_FIXTURE);
      expect(jobs[0].url).toContain('consultant-implementare-xrp-senior');
      expect(jobs[1].url).toContain('account-manager');
    });

    it('should extract locations from text-editor', () => {
      const jobs = index.parseJobsFromHTML(HTML_FIXTURE);
      expect(jobs[0].location).toContain('București');
      expect(jobs[1].location).toContain('Cluj-Napoca');
    });

    it('should set workmode from job type', () => {
      const jobs = index.parseJobsFromHTML(HTML_FIXTURE);
      expect(jobs[0].workmode).toBe('on-site');
      expect(jobs[1].workmode).toBe('on-site');
    });

    it('should return empty array for empty HTML', () => {
      const jobs = index.parseJobsFromHTML('<html></html>');
      expect(jobs).toEqual([]);
    });
  });

  describe('mapToJobModel', () => {
    it('should map raw job to job model format', () => {
      const raw = {
        url: 'https://seniorsoftware.ro/cariere/test/',
        title: 'Test Job',
        workmode: 'on-site',
        location: ['București'],
        tags: ['it']
      };
      const result = index.mapToJobModel(raw, '15525700', 'SENIOR SOFTWARE AGENCY SRL');
      expect(result.url).toBe(raw.url);
      expect(result.title).toBe(raw.title);
      expect(result.company).toBe('SENIOR SOFTWARE AGENCY SRL');
      expect(result.cif).toBe('15525700');
      expect(result.status).toBe('scraped');
      expect(result.location).toEqual(['București']);
    });

    it('should remove undefined fields', () => {
      const raw = {
        url: 'https://seniorsoftware.ro/cariere/test/',
        title: 'Test Job',
        workmode: undefined,
        location: ['București'],
        tags: undefined
      };
      const result = index.mapToJobModel(raw, '15525700', 'TEST');
      expect(result.workmode).toBeUndefined();
      expect(result.tags).toBeUndefined();
    });
  });

  describe('transformJobsForSOLR', () => {
    it('should keep company uppercase', () => {
      const payload = {
        company: 'senior software agency srl',
        jobs: [{
          url: 'https://seniorsoftware.ro/cariere/test/',
          title: 'Test',
          location: ['București'],
          workmode: 'on-site'
        }]
      };
      const result = index.transformJobsForSOLR(payload);
      expect(result.company).toBe('SENIOR SOFTWARE AGENCY SRL');
    });

    it('should normalize workmode values', () => {
      const payload = {
        company: 'TEST',
        jobs: [
          { url: 'https://ex.com/1', title: 'Remote', location: ['București'], workmode: 'remote' },
          { url: 'https://ex.com/2', title: 'On-site', location: ['București'], workmode: 'on-site' },
          { url: 'https://ex.com/3', title: 'Hybrid', location: ['București'], workmode: 'hybrid' }
        ]
      };
      const result = index.transformJobsForSOLR(payload);
      expect(result.jobs[0].workmode).toBe('remote');
      expect(result.jobs[1].workmode).toBe('on-site');
      expect(result.jobs[2].workmode).toBe('hybrid');
    });

    it('should handle empty jobs array', () => {
      const result = index.transformJobsForSOLR({ company: 'TEST', jobs: [] });
      expect(result.jobs).toEqual([]);
    });
  });
});
