import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { BACKEND_API_BASE_URL } from '../../shared/infrastructure/api/api.config';
import { EmissionRecord, EmissionRecordInput } from '../domain/model/emission-record.model';
import { EmissionScope } from '../domain/model/emission-scope';
import { OrganizationContextService } from './acl/organization-context.service';
import {
  ActivityDataResource,
  EmissionsBackendRepository,
  EmissionSourceResource
} from './emissions-backend.repository';

const SOURCES_URL = `${BACKEND_API_BASE_URL}/emission-sources`;
const ACTIVITY_URL = `${BACKEND_API_BASE_URL}/activity-data`;

const SOURCE: EmissionSourceResource = {
  id: 'src-1',
  organizationId: 1,
  facilityId: '3',
  facilityName: 'Lima Production Plant',
  name: 'Natural gas boiler',
  type: 'Stationary combustion',
  scope: EmissionScope.Scope1,
  createdAt: '2026-11-01T10:00:00Z'
};

const ACTIVITY: ActivityDataResource = {
  id: 'act-1',
  organizationId: 1,
  emissionSourceId: 'src-1',
  sourceName: 'Natural gas boiler',
  facilityName: 'Lima Production Plant',
  scope: EmissionScope.Scope1,
  period: '2026-10',
  quantity: 120.5,
  unit: 'm3',
  origin: 'MANUAL',
  recordedAt: '2026-11-01T10:00:00Z'
};

const INPUT: EmissionRecordInput = {
  sourceName: 'Natural gas boiler',
  sourceType: 'Stationary combustion',
  facilityId: '3',
  facilityName: 'Lima Production Plant',
  scope: EmissionScope.Scope1,
  quantity: 120.5,
  unit: 'm3',
  period: '2026-10',
  origin: 'MANUAL'
};

describe('EmissionsBackendRepository', () => {
  let repository: EmissionsBackendRepository;
  let http: HttpTestingController;
  const organizationContext = {
    currentOrganizationId: () => 1,
    getFacilities: vi.fn(() => of([{ id: '3', name: 'Lima Production Plant' }]))
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: OrganizationContextService, useValue: organizationContext }
      ]
    });
    repository = TestBed.inject(EmissionsBackendRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the records of the organization from Spring Boot', () => {
    let records: EmissionRecord[] = [];
    repository.getAll(1).subscribe(result => (records = result));

    http.expectOne(req => req.url === SOURCES_URL && req.params.get('organizationId') === '1').flush([SOURCE]);
    http.expectOne(req => req.url === ACTIVITY_URL && req.params.get('organizationId') === '1').flush([ACTIVITY]);

    expect(records).toHaveLength(1);
    expect(records[0].source.name).toBe('Natural gas boiler');
    expect(records[0].activityData.quantity).toBe(120.5);
  });

  it('reads the facilities through Organization Management', () => {
    let names: string[] = [];
    repository.getFacilities(1).subscribe(facilities => (names = facilities.map(f => f.name)));
    expect(organizationContext.getFacilities).toHaveBeenCalledWith(1);
    expect(names).toEqual(['Lima Production Plant']);
  });

  it('creates the source and then its activity data without client generated ids', () => {
    let created: EmissionRecord | undefined;
    repository.create(1, INPUT).subscribe(record => (created = record));

    const sourceRequest = http.expectOne(SOURCES_URL);
    expect(sourceRequest.request.method).toBe('POST');
    expect(sourceRequest.request.body).toEqual({
      organizationId: 1, facilityId: '3', facilityName: 'Lima Production Plant',
      name: 'Natural gas boiler', type: 'Stationary combustion', scope: 'SCOPE_1'
    });
    sourceRequest.flush(SOURCE);

    const activityRequest = http.expectOne(ACTIVITY_URL);
    expect(activityRequest.request.method).toBe('POST');
    expect(activityRequest.request.body).toEqual({
      emissionSourceId: 'src-1', period: '2026-10', quantity: 120.5, unit: 'm3', origin: 'MANUAL'
    });
    activityRequest.flush(ACTIVITY);

    expect(created?.activityData.id).toBe('act-1');
  });

  it('removes the new source when the activity data is rejected', () => {
    let failed = false;
    repository.create(1, INPUT).subscribe({ error: () => (failed = true) });

    http.expectOne(SOURCES_URL).flush(SOURCE);
    http.expectOne(ACTIVITY_URL).flush({ message: 'quantity must be positive' }, { status: 400, statusText: 'Bad Request' });
    const rollback = http.expectOne(`${SOURCES_URL}/src-1`);
    expect(rollback.request.method).toBe('DELETE');
    rollback.flush(null, { status: 204, statusText: 'No Content' });

    expect(failed).toBe(true);
  });

  it('updates with PUT on the existing source and activity data', () => {
    const record = loadRecord();
    repository.update(1, record, { ...INPUT, quantity: 200 }).subscribe();

    const sourceRequest = http.expectOne(`${SOURCES_URL}/src-1`);
    expect(sourceRequest.request.method).toBe('PUT');
    sourceRequest.flush(SOURCE);

    const activityRequest = http.expectOne(`${ACTIVITY_URL}/act-1`);
    expect(activityRequest.request.method).toBe('PUT');
    expect(activityRequest.request.body.quantity).toBe(200);
    activityRequest.flush({ ...ACTIVITY, quantity: 200 });
  });

  it('deletes the activity data and then the source when it has no other data', () => {
    const record = loadRecord();
    let done = false;
    repository.delete(record).subscribe(() => (done = true));

    http.expectOne(req => req.method === 'DELETE' && req.url === `${ACTIVITY_URL}/act-1`).flush(null);
    http.expectOne(req => req.method === 'GET' && req.params.get('emissionSourceId') === 'src-1').flush([]);
    http.expectOne(req => req.method === 'DELETE' && req.url === `${SOURCES_URL}/src-1`).flush(null);

    expect(done).toBe(true);
  });

  it('keeps the source when other activity data still uses it', () => {
    const record = loadRecord();
    let done = false;
    repository.delete(record).subscribe(() => (done = true));

    http.expectOne(`${ACTIVITY_URL}/act-1`).flush(null);
    http.expectOne(req => req.params.get('emissionSourceId') === 'src-1').flush([{ ...ACTIVITY, id: 'act-2' }]);

    expect(done).toBe(true);
  });

  function loadRecord(): EmissionRecord {
    let record!: EmissionRecord;
    repository.getAll(1).subscribe(records => (record = records[0]));
    http.expectOne(req => req.url === SOURCES_URL).flush([SOURCE]);
    http.expectOne(req => req.url === ACTIVITY_URL).flush([ACTIVITY]);
    return record;
  }
});
