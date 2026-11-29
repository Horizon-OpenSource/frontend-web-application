import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import {
  BACKEND_API_BASE_URL
} from '../../shared/infrastructure/api/api.config';

import {
  AnalyticsBackendRepository
} from './analytics-backend.repository';

const BASE_URL = `${BACKEND_API_BASE_URL}/analytics`;

describe('AnalyticsBackendRepository', () => {

  let repository: AnalyticsBackendRepository;
  let http: HttpTestingController;

  beforeEach(() => {

    localStorage.clear();
    localStorage.setItem('ecotrack.currentOrganizationId', '1');

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    repository = TestBed.inject(
      AnalyticsBackendRepository
    );

    http = TestBed.inject(
      HttpTestingController
    );
  });

  afterEach(() => http.verify());

  // Organization Management

  it('reads the organization name from Spring Boot', async () => {

    localStorage.setItem(
      'ecotrack.currentOrganizationId',
      '5'
    );

    const pending = repository.getOrganizationName();

    const request = http.expectOne(
      `${BACKEND_API_BASE_URL}/organizations/5`
    );

    expect(request.request.method).toBe('GET');

    request.flush({
      id: 5,
      name: 'Eco Industries'
    });

    expect(await pending).toBe('Eco Industries');
  });

  // Reporting Periods

  it('reads reporting periods from real footprint summaries', async () => {

    const pending = repository.getPeriods();

    const request = http.expectOne(
      req => req.url === `${BASE_URL}/summary`
    );

    expect(request.request.method).toBe('GET');

    request.flush([
      {
        period: '2026-02',
        hasData: true,
        total: 15,
        scopes: [
          { scope: 'SCOPE_1', tonnes: 5 },
          { scope: 'SCOPE_2', tonnes: 10 }
        ]
      }
    ]);

    const periods = await pending;

    expect(periods).toHaveLength(1);
    expect(periods[0].id).toBe('2026-02');
    expect(periods[0].startDate).toBe('2026-02-01');
    expect(periods[0].endDate).toBe('2026-02-28');
  });

  // Goals and Reduction Plans

  it('reads environmental goals from Spring Boot', async () => {

    const pending = repository.getGoals();

    const request = http.expectOne(
      req => req.url ===
        `${BACKEND_API_BASE_URL}/reduction-goals`
    );

    expect(request.request.method).toBe('GET');

    expect(
      request.request.params.get('organizationId')
    ).toBe('1');

    request.flush([
      {
        id: 'goal-1',
        organizationId: 1,
        name: 'Reduce emissions',
        baselineValue: 100,
        targetValue: 80,
        targetDate: '2027-06-30',
        status: 'ACTIVE',
        progress: {
          period: '2026-11',
          currentValue: 90,
          percentage: 50
        }
      }
    ]);

    const goals = await pending;

    expect(goals).toHaveLength(1);
    expect(goals[0].targetReductionPercent).toBe(20);
    expect(goals[0].progressPercent).toBe(50);
    expect(goals[0].status).toBe('active');
  });

  it('preserves unavailable goal progress as null', async () => {

    const pending = repository.getGoals();

    const request = http.expectOne(
      req => req.url ===
        `${BACKEND_API_BASE_URL}/reduction-goals`
    );

    request.flush([
      {
        id: 'goal-2',
        organizationId: 1,
        name: 'Reduce Scope 2 emissions',
        baselineValue: 100,
        targetValue: 85,
        targetDate: '2027-12-31',
        status: 'ACTIVE',
        progress: null
      }
    ]);

    const goals = await pending;

    expect(goals).toHaveLength(1);
    expect(goals[0].targetReductionPercent).toBe(15);
    expect(goals[0].progressPercent).toBeNull();
  });

  // Environmental Indicators

  it('reads the summaries of the current organization from the Spring Boot API', async () => {

    localStorage.setItem(
      'ecotrack.currentOrganizationId',
      '5'
    );

    const pending = repository.getSummaries();

    const request = http.expectOne(
      req => req.url === `${BASE_URL}/summary`
    );

    expect(request.request.method).toBe('GET');

    expect(
      request.request.params.get('organizationId')
    ).toBe('5');

    request.flush([
      {
        period: '2026-01',
        hasData: true,
        total: 14.5,
        scopes: [
          { scope: 'SCOPE_1', tonnes: 2.5 },
          { scope: 'SCOPE_2', tonnes: 12 },
          { scope: 'SCOPE_3', tonnes: null }
        ]
      }
    ]);

    const summaries = await pending;

    expect(summaries).toHaveLength(1);
    expect(summaries[0].periodId).toBe('2026-01');
    expect(summaries[0].tonnesFor('scope1')).toBe(2.5);
    expect(summaries[0].tonnesFor('scope3')).toBeNull();
    expect(summaries[0].totalTonnesCo2e).toBe(14.5);
  });

  it('returns no summaries when there are no calculations', async () => {

    const pending = repository.getSummaries();

    const request = http.expectOne(
      req => req.url === `${BASE_URL}/summary`
    );

    request.flush([]);

    expect(await pending).toEqual([]);
  });

  // Organization Context

  it('rejects requests without an organization context', async () => {

    localStorage.removeItem('ecotrack.currentOrganizationId');

    await expect(repository.getReports())
      .rejects.toThrow('Organization context is required');

    http.expectNone(req => req.url === `${BASE_URL}/reports`);
  });

  // Reports History

  it('maps the reports of the API to the reports of the application', async () => {

    const pending = repository.getReports();

    http.expectOne(
      req => req.url === `${BASE_URL}/reports`
    ).flush([
      {
        id: 7,
        organizationId: 1,
        type: 'PERIOD',
        period: '2026-02',
        totalTonnes: 16.6,
        status: 'DOWNLOADED',
        generatedAt: '2026-11-13T01:26:31'
      },
      {
        id: 8,
        organizationId: 1,
        type: 'CONSOLIDATED',
        period: null,
        totalTonnes: 31.1,
        status: 'GENERATED',
        generatedAt: '2026-11-13T01:30:00'
      }
    ]);

    const [period, consolidated] = await pending;

    expect(period.id).toBe('7');
    expect(period.type).toBe('period');
    expect(period.periodId).toBe('2026-02');

    expect(period.title).toBe(
      'ecotrack-2026-02-period-report'
    );

    expect(period.isDownloadable).toBe(true);

    expect(consolidated.type).toBe('consolidated');
    expect(consolidated.periodId).toBe('ALL');

    expect(consolidated.title).toBe(
      'ecotrack-all-periods-consolidated-report'
    );

    expect(consolidated.totalTonnesCo2e).toBe(31.1);
  });

  // Report Generation

  it('creates a period report through the API', async () => {

    const pending = repository.createReport(
      'period',
      '2026-02'
    );

    const request = http.expectOne(
      `${BASE_URL}/reports/period`
    );

    expect(request.request.method).toBe('POST');

    expect(request.request.body).toEqual({
      organizationId: 1,
      period: '2026-02'
    });

    request.flush({
      id: 9,
      organizationId: 1,
      type: 'PERIOD',
      period: '2026-02',
      totalTonnes: 16.6,
      status: 'GENERATED',
      generatedAt: '2026-11-13T02:00:00'
    });

    expect((await pending).id).toBe('9');
  });

  it('creates a consolidated report through the API', async () => {

    const pending = repository.createReport(
      'consolidated',
      'ALL'
    );

    const request = http.expectOne(
      `${BASE_URL}/reports/consolidated`
    );

    expect(request.request.method).toBe('POST');

    expect(request.request.body).toEqual({
      organizationId: 1
    });

    request.flush({
      id: 10,
      organizationId: 1,
      type: 'CONSOLIDATED',
      period: null,
      totalTonnes: 31.1,
      status: 'GENERATED',
      generatedAt: '2026-11-13T02:05:00'
    });

    const report = await pending;

    expect(report.type).toBe('consolidated');
    expect(report.periodId).toBe('ALL');
    expect(report.totalTonnesCo2e).toBe(31.1);
  });

  // Report Download

  it('downloads the CSV report from Spring Boot', async () => {

    const pending = repository.downloadReportCsv('7');

    const request = http.expectOne(
      `${BASE_URL}/reports/7/download`
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('text');

    request.flush(
      'Period,Scope,Tonnes CO2e\n2026-02,SCOPE_1,5'
    );

    expect(await pending).toContain(
      '2026-02,SCOPE_1,5'
    );
  });

  it('rejects the download when the report does not exist', async () => {

    const pending = repository.downloadReportCsv('999');

    const assertion = expect(pending).rejects.toMatchObject({
      status: 404
    });

    const request = http.expectOne(
      `${BASE_URL}/reports/999/download`
    );

    request.flush(
      'Report not found',
      {
        status: 404,
        statusText: 'Not Found'
      }
    );

    await assertion;
  });

});
