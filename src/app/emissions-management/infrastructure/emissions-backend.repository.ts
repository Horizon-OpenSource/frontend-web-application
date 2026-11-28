import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, switchMap, throwError } from 'rxjs';

import { BACKEND_API_BASE_URL } from '../../shared/infrastructure/api/api.config';
import { ActivityData, ActivityDataOrigin } from '../domain/model/activity-data.entity';
import { EmissionRecord, EmissionRecordInput, FacilityOption } from '../domain/model/emission-record.model';
import { EmissionScope } from '../domain/model/emission-scope';
import { EmissionSource } from '../domain/model/emission-source.entity';
import { EmissionsRepository } from '../domain/repository/emissions.repository';
import { OrganizationContextService } from './acl/organization-context.service';

/** Emission source as returned by the Spring Boot API. */
export interface EmissionSourceResource {
  id: string;
  organizationId: number;
  facilityId: string;
  facilityName: string;
  name: string;
  type: string;
  scope: EmissionScope;
  createdAt: string;
}

/** Activity data as returned by the Spring Boot API. */
export interface ActivityDataResource {
  id: string;
  organizationId: number;
  emissionSourceId: string;
  sourceName: string;
  facilityName: string;
  scope: EmissionScope;
  period: string;
  quantity: number;
  unit: string;
  origin: ActivityDataOrigin;
  recordedAt: string;
}

/** Emissions Management repository backed by the Spring Boot RESTful Web Services. */
@Injectable({ providedIn: 'root' })
export class EmissionsBackendRepository extends EmissionsRepository {
  private readonly http = inject(HttpClient);
  private readonly organizationContext = inject(OrganizationContextService);
  private readonly sourcesUrl = `${BACKEND_API_BASE_URL}/emission-sources`;
  private readonly activityDataUrl = `${BACKEND_API_BASE_URL}/activity-data`;

  getAll(organizationId: number): Observable<EmissionRecord[]> {
    const params = { organizationId };
    return forkJoin({
      sources: this.http.get<EmissionSourceResource[]>(this.sourcesUrl, { params }),
      activities: this.http.get<ActivityDataResource[]>(this.activityDataUrl, { params })
    }).pipe(
      map(({ sources, activities }) => {
        const sourcesById = new Map(sources.map(source => [source.id, source]));
        return activities
          .filter(activity => sourcesById.has(activity.emissionSourceId))
          .map(activity => toRecord(sourcesById.get(activity.emissionSourceId)!, activity));
      })
    );
  }

  getFacilities(organizationId: number): Observable<FacilityOption[]> {
    return this.organizationContext.getFacilities(organizationId);
  }

  create(organizationId: number, input: EmissionRecordInput): Observable<EmissionRecord> {
    return this.http.post<EmissionSourceResource>(this.sourcesUrl, toSourceBody(organizationId, input)).pipe(
      switchMap(source =>
        this.http.post<ActivityDataResource>(this.activityDataUrl, toActivityBody(source.id, input)).pipe(
          map(activity => toRecord(source, activity)),
          // Do not leave a source without activity data when the second request fails.
          catchError(error => this.http.delete<void>(`${this.sourcesUrl}/${source.id}`).pipe(
            catchError(() => throwError(() => error)),
            switchMap(() => throwError(() => error))
          ))
        ))
    );
  }

  update(organizationId: number, record: EmissionRecord, input: EmissionRecordInput): Observable<EmissionRecord> {
    const sourceId = record.source.id;
    return this.http.put<EmissionSourceResource>(`${this.sourcesUrl}/${sourceId}`, toSourceBody(organizationId, input)).pipe(
      switchMap(source =>
        this.http.put<ActivityDataResource>(`${this.activityDataUrl}/${record.activityData.id}`, toActivityBody(sourceId, input))
          .pipe(map(activity => toRecord(source, activity))))
    );
  }

  delete(record: EmissionRecord): Observable<void> {
    const sourceId = record.source.id;
    return this.http.delete<void>(`${this.activityDataUrl}/${record.activityData.id}`).pipe(
      switchMap(() => this.http.get<ActivityDataResource[]>(this.activityDataUrl, { params: { emissionSourceId: sourceId } })),
      switchMap(remaining => remaining.length === 0
        ? this.http.delete<void>(`${this.sourcesUrl}/${sourceId}`)
        : of(undefined)),
      map(() => undefined)
    );
  }
}

function toSourceBody(organizationId: number, input: EmissionRecordInput) {
  return {
    organizationId,
    facilityId: input.facilityId,
    facilityName: input.facilityName,
    name: input.sourceName,
    type: input.sourceType,
    scope: input.scope
  };
}

function toActivityBody(emissionSourceId: string, input: EmissionRecordInput) {
  return {
    emissionSourceId,
    period: input.period,
    quantity: input.quantity,
    unit: input.unit,
    origin: input.origin
  };
}

function toRecord(source: EmissionSourceResource, activity: ActivityDataResource): EmissionRecord {
  return {
    source: new EmissionSource({
      id: source.id,
      facilityId: source.facilityId,
      facilityName: source.facilityName,
      name: source.name,
      type: source.type,
      scope: source.scope,
      createdAt: source.createdAt
    }),
    activityData: new ActivityData({
      id: activity.id,
      emissionSourceId: activity.emissionSourceId,
      period: activity.period,
      quantity: Number(activity.quantity),
      unit: activity.unit,
      origin: activity.origin,
      recordedAt: activity.recordedAt
    })
  };
}
