import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';

import { ActivityData } from '../domain/model/activity-data.entity';
import { EmissionRecord, EmissionRecordInput, FacilityOption } from '../domain/model/emission-record.model';
import { EmissionScope } from '../domain/model/emission-scope';
import { EmissionSource } from '../domain/model/emission-source.entity';
import { EmissionsRepository } from '../domain/repository/emissions.repository';
import { OrganizationContextService } from '../infrastructure/acl/organization-context.service';
import { EmissionsStore } from './emissions.store';

/** In-memory test double of the repository contract (no Mock API, no browser storage). */
class InMemoryEmissionsRepository extends EmissionsRepository {
  readonly records = new Map<number, EmissionRecord[]>();
  private sequence = 0;

  constructor() {
    super();
    this.records.set(1, [
      this.build(1, 'Natural gas boiler', EmissionScope.Scope1, 1250, 'm3', '2026-01'),
      this.build(1, 'Purchased electricity', EmissionScope.Scope2, 48200, 'kWh', '2026-01'),
      this.build(1, 'Office electricity', EmissionScope.Scope2, 12950, 'kWh', '2026-02'),
      this.build(1, 'Business air travel', EmissionScope.Scope3, 18750, 'km', '2026-02')
    ]);
    this.records.set(2, [this.build(2, 'Other organization boiler', EmissionScope.Scope1, 10, 'm3', '2026-01')]);
  }

  getAll(organizationId: number): Observable<EmissionRecord[]> {
    return of([...(this.records.get(organizationId) ?? [])]);
  }

  getFacilities(): Observable<FacilityOption[]> {
    return of([{ id: '3', name: 'Lima Production Plant' }]);
  }

  create(organizationId: number, input: EmissionRecordInput): Observable<EmissionRecord> {
    if (input.quantity <= 0) return throwError(() => new Error('quantity must be positive'));
    const record = this.build(organizationId, input.sourceName, input.scope, input.quantity, input.unit, input.period);
    this.records.get(organizationId)!.push(record);
    return of(record);
  }

  update(organizationId: number, record: EmissionRecord, input: EmissionRecordInput): Observable<EmissionRecord> {
    const updated = this.build(organizationId, input.sourceName, input.scope, input.quantity, input.unit, input.period,
      record.source.id, record.activityData.id);
    return of(updated);
  }

  delete(): Observable<void> {
    return of(undefined);
  }

  private build(organizationId: number, name: string, scope: EmissionScope, quantity: number, unit: string, period: string,
                sourceId = `src-${++this.sequence}`, activityId = `act-${this.sequence}`): EmissionRecord {
    return {
      source: new EmissionSource({
        id: sourceId, facilityId: '3', facilityName: 'Lima Production Plant', name, type: 'Test',
        scope, createdAt: '2026-11-01T10:00:00Z'
      }),
      activityData: new ActivityData({
        id: activityId, emissionSourceId: sourceId, period, quantity, unit, origin: 'MANUAL',
        recordedAt: '2026-11-01T10:00:00Z'
      })
    };
  }
}

describe('EmissionsStore', () => {
  let store: EmissionsStore;
  let organizationId: number;

  beforeEach(() => {
    organizationId = 1;
    TestBed.configureTestingModule({
      providers: [
        { provide: EmissionsRepository, useClass: InMemoryEmissionsRepository },
        { provide: OrganizationContextService, useValue: { currentOrganizationId: () => organizationId } }
      ]
    });
    store = TestBed.inject(EmissionsStore);
    store.load().subscribe();
  });

  it('loads only the records of the current organization', () => {
    expect(store.totalRecords()).toBe(4);
    expect(store.scope1Count()).toBe(1);
    expect(store.scope2Count()).toBe(2);
    expect(store.scope3Count()).toBe(1);
    expect(store.facilities()).toEqual([{ id: '3', name: 'Lima Production Plant' }]);

    organizationId = 2;
    store.load().subscribe();
    expect(store.totalRecords()).toBe(1);
  });

  it('filters records by search, scope and period', () => {
    store.setSearch('electricity');
    expect(store.filteredRecords()).toHaveLength(2);

    store.setScope(EmissionScope.Scope2);
    store.setPeriod('2026-01');
    expect(store.filteredRecords()).toHaveLength(1);
    expect(store.filteredRecords()[0].source.name).toBe('Purchased electricity');

    store.clearFilters();
    expect(store.filteredRecords()).toHaveLength(4);
  });

  it('creates, updates and deletes an emission record', () => {
    const input: EmissionRecordInput = {
      sourceName: 'Emergency generator',
      sourceType: 'Stationary combustion',
      facilityId: '3',
      facilityName: 'Lima Production Plant',
      scope: EmissionScope.Scope1,
      quantity: 300,
      unit: 'L',
      period: '2026-04',
      origin: 'MANUAL'
    };

    store.create(input).subscribe();
    const created = store.records().at(-1)!;
    expect(store.totalRecords()).toBe(5);

    store.update(created.activityData.id, { ...input, quantity: 450 }).subscribe();
    expect(store.records().at(-1)?.activityData.quantity).toBe(450);

    store.delete(created.activityData.id).subscribe();
    expect(store.totalRecords()).toBe(4);
  });

  it('keeps the records unchanged when the backend rejects the data', () => {
    let failed = false;
    store.create({
      sourceName: 'Invalid', sourceType: 'Test', facilityId: '3', facilityName: 'Lima Production Plant',
      scope: EmissionScope.Scope1, quantity: 0, unit: 'L', period: '2026-04', origin: 'MANUAL'
    }).subscribe({ error: () => (failed = true) });

    expect(failed).toBe(true);
    expect(store.totalRecords()).toBe(4);
  });
});
