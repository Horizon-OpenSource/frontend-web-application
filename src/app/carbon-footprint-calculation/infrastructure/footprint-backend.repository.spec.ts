import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { BACKEND_API_BASE_URL } from '../../shared/infrastructure/api/api.config';
import { FootprintScope } from '../domain/model/footprint-scope';
import { FootprintOrganizationContext } from './acl/organization-context.service';
import { FootprintBackendRepository, FootprintCalculationResource } from './footprint-backend.repository';

const CALCULATION: FootprintCalculationResource = {
  id: 'calc-1',
  organizationId: '1',
  period: '2026-10',
  calculatedAt: '2026-11-01T10:00:00Z',
  total: 70,
  items: [
    {
      id: 'item-1', activityDataId: 'a1', sourceName: 'Boiler', scope: FootprintScope.Scope1, quantity: 10,
      unit: 'm3', emissionFactorId: 'f-gas', factorName: 'Natural gas', factorValue: 2, emissions: 20,
    },
    {
      id: 'item-2', activityDataId: 'a2', sourceName: 'Grid', scope: FootprintScope.Scope2, quantity: 100,
      unit: 'kWh', emissionFactorId: 'f-grid', factorName: 'Grid electricity', factorValue: 0.5, emissions: 50,
    },
  ],
};

describe('FootprintBackendRepository', () => {
  let repository: FootprintBackendRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        FootprintBackendRepository,
        { provide: FootprintOrganizationContext, useValue: { currentOrganizationId: () => 1 } },
      ],
    });
    repository = TestBed.inject(FootprintBackendRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('reads the activity data of the organization from Emissions Management', async () => {
    const result = repository.getActivityData();
    http
      .expectOne((req) => req.url === `${BACKEND_API_BASE_URL}/activity-data` && req.params.get('organizationId') === '1')
      .flush([
        {
          id: 'a1', emissionSourceId: 's1', sourceName: 'Boiler', facilityName: 'Lima Plant',
          scope: 'SCOPE_1', period: '2026-10', quantity: 10, unit: 'm3',
        },
      ]);
    expect((await result)[0]).toMatchObject({ id: 'a1', facilityName: 'Lima Plant', quantity: 10 });
  });

  it('selects a factor with PUT and removes it with DELETE', async () => {
    const saved = repository.saveAssignment('a1', 'f-gas');
    const put = http.expectOne(`${BACKEND_API_BASE_URL}/factor-assignments/a1`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ organizationId: 1, emissionFactorId: 'f-gas' });
    put.flush({});
    await saved;

    const removed = repository.saveAssignment('a1', null);
    const del = http.expectOne((req) => req.method === 'DELETE' && req.params.get('organizationId') === '1');
    del.flush(null, { status: 404, statusText: 'Not Found' });
    await expect(removed).resolves.toBeUndefined();
  });

  it('asks the backend to calculate and returns one result per activity data record', async () => {
    const outcome = repository.calculate('2026-10');
    const post = http.expectOne(`${BACKEND_API_BASE_URL}/footprint-calculations`);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ organizationId: 1, period: '2026-10' });
    post.flush(CALCULATION);

    const result = await outcome;
    expect(result.status).toBe('COMPLETED');
    if (result.status === 'COMPLETED') {
      expect(result.total).toBe(70);
      expect(result.calculations.map((item) => item.resultValue)).toEqual([20, 50]);
      expect(result.calculations[0].period).toBe('2026-10');
    }
  });

  it('returns the pending items when the backend cannot calculate the period', async () => {
    const outcome = repository.calculate('2026-10');
    http.expectOne(`${BACKEND_API_BASE_URL}/footprint-calculations`).flush(
      { period: '2026-10', pending: [{ reason: 'MISSING_FACTOR', activityDataId: 'a2', sourceName: 'Grid' }] },
      { status: 422, statusText: 'Unprocessable Content' },
    );

    expect(await outcome).toEqual({
      status: 'INCOMPLETE',
      period: '2026-10',
      pending: [{ reason: 'MISSING_FACTOR', activityDataId: 'a2', sourceName: 'Grid' }],
    });
  });

  it('loads the latest calculation of each period', async () => {
    const result = repository.getCalculations();
    http
      .expectOne((req) => req.url === `${BACKEND_API_BASE_URL}/footprint-calculations/latest`)
      .flush([CALCULATION]);
    expect((await result).map((item) => item.activityDataId)).toEqual(['a1', 'a2']);
  });
});
