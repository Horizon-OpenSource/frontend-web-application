import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { BACKEND_API_BASE_URL } from '../../../shared/infrastructure/api/api.config';
import { EmissionSourceOption } from '../../domain/model/data-integration.model';

/** Emission source as published by the Emissions Management REST resource. */
interface EmissionSourceResource {
  id: string;
  name: string;
  facilityName: string;
  scope: string;
}

/**
 * Anti-corruption layer between Data Integration and Emissions Management. It reads the emission sources
 * through the published REST resource of Emissions Management and keeps only what the CSV template needs.
 */
@Injectable({ providedIn: 'root' })
export class EmissionSourcesCatalog {
  private readonly http = inject(HttpClient);

  sourcesOf(organizationId: number): Observable<EmissionSourceOption[]> {
    return this.http.get<EmissionSourceResource[]>(`${BACKEND_API_BASE_URL}/emission-sources`, {
      params: { organizationId }
    }).pipe(map(sources => sources.map(({ id, name, facilityName, scope }) => ({ id, name, facilityName, scope }))));
  }
}
