import { computed, inject, Injectable, signal } from '@angular/core';
import { EmissionRecord, EmissionRecordInput } from '../domain/model/emission-record.model';
import { EmissionScope } from '../domain/model/emission-scope';
import { forkJoin, Observable, tap } from 'rxjs';
import { EmissionsRepository } from '../domain/repository/emissions.repository';
import { OrganizationContextService } from '../infrastructure/acl/organization-context.service';
import { FacilityOption } from '../domain/model/emission-record.model';
import { normalizeSearchText } from './search-text';

@Injectable({ providedIn: 'root' })
export class EmissionsStore {
  private readonly repository = inject(EmissionsRepository);
  private readonly organizationContext = inject(OrganizationContextService);
  private readonly recordsSignal = signal<EmissionRecord[]>([]);
  private readonly facilitiesSignal = signal<FacilityOption[]>([]);
  private readonly searchSignal = signal('');
  private readonly scopeSignal = signal<EmissionScope | 'ALL'>('ALL');
  private readonly periodSignal = signal('ALL');
  private readonly sourceSignal = signal('ALL');

  readonly records = this.recordsSignal.asReadonly();
  readonly search = this.searchSignal.asReadonly();
  readonly scope = this.scopeSignal.asReadonly();
  readonly period = this.periodSignal.asReadonly();
  readonly source = this.sourceSignal.asReadonly();
  readonly facilities = this.facilitiesSignal.asReadonly();

  readonly periods = computed(() =>
    [...new Set(this.recordsSignal().map(record => record.activityData.period))].sort().reverse()
  );

  readonly sourceOptions = computed(() =>
    [...new Set(this.recordsSignal().map(record => record.source.name))].sort()
  );

  readonly filteredRecords = computed(() => {
    const term = normalizeSearchText(this.searchSignal());
    const scope = this.scopeSignal();
    const period = this.periodSignal();
    const source = this.sourceSignal();

    return this.recordsSignal().filter(record => {
      const searchable = normalizeSearchText([
        record.source.name,
        record.source.type,
        record.source.facilityName,
        record.source.scope.replace('_', ' '),
        record.activityData.period,
        record.activityData.unit,
        record.activityData.origin
      ].join(' '));

      return (!term || searchable.includes(term))
        && (scope === 'ALL' || record.source.scope === scope)
        && (period === 'ALL' || record.activityData.period === period)
        && (source === 'ALL' || record.source.name === source);
    });
  });

  readonly totalRecords = computed(() => this.recordsSignal().length);
  readonly scope1Count = computed(() => this.countByScope(EmissionScope.Scope1));
  readonly scope2Count = computed(() => this.countByScope(EmissionScope.Scope2));
  readonly scope3Count = computed(() => this.countByScope(EmissionScope.Scope3));

  load(): Observable<{ records: EmissionRecord[]; facilities: FacilityOption[] }> {
    const organizationId = this.organizationContext.currentOrganizationId();
    return forkJoin({
      records: this.repository.getAll(organizationId),
      facilities: this.repository.getFacilities(organizationId)
    }).pipe(
      tap(({ records, facilities }) => {
        this.recordsSignal.set(records);
        this.facilitiesSignal.set(facilities);
        this.clearUnavailableFilters();
      })
    );
  }

  private clearUnavailableFilters(): void {
    if (this.periodSignal() !== 'ALL' && !this.periods().includes(this.periodSignal())) this.periodSignal.set('ALL');
    if (this.sourceSignal() !== 'ALL' && !this.sourceOptions().includes(this.sourceSignal())) this.sourceSignal.set('ALL');
  }

  setSearch(value: string): void {
    this.searchSignal.set(value);
  }

  setScope(value: EmissionScope | 'ALL'): void {
    this.scopeSignal.set(value);
  }

  setPeriod(value: string): void {
    this.periodSignal.set(value);
  }

  setSource(value: string): void {
    this.sourceSignal.set(value);
  }

  clearFilters(): void {
    this.searchSignal.set('');
    this.scopeSignal.set('ALL');
    this.periodSignal.set('ALL');
    this.sourceSignal.set('ALL');
  }

  create(input: EmissionRecordInput): Observable<EmissionRecord> {
    return this.repository.create(this.organizationContext.currentOrganizationId(), input).pipe(tap(record => {
      this.recordsSignal.update(records => [...records, record]);
      this.clearUnavailableFilters();
    }));
  }

  update(activityDataId: string, input: EmissionRecordInput): Observable<EmissionRecord> {
    const current = this.findRecord(activityDataId);
    return this.repository.update(this.organizationContext.currentOrganizationId(), current, input).pipe(tap(updated => {
      // Other records of the same source show its updated details too.
      this.recordsSignal.update(records => records.map(record => record.activityData.id === activityDataId
        ? updated
        : record.source.id === updated.source.id ? { ...record, source: updated.source } : record));
      this.clearUnavailableFilters();
    }));
  }

  delete(activityDataId: string): Observable<void> {
    return this.repository.delete(this.findRecord(activityDataId)).pipe(tap(() => {
      this.recordsSignal.update(records => records.filter(record => record.activityData.id !== activityDataId));
      this.clearUnavailableFilters();
    }));
  }

  private findRecord(activityDataId: string): EmissionRecord {
    const record = this.recordsSignal().find(item => item.activityData.id === activityDataId);
    if (!record) throw new Error(`Emission record ${activityDataId} is not loaded.`);
    return record;
  }

  private countByScope(scope: EmissionScope): number {
    return this.recordsSignal().filter(record => record.source.scope === scope).length;
  }
}
