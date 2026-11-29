import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { OrganizationStore } from '../../../organization-management/application/organization.store';
import { OrganizationRepository } from '../../../organization-management/domain/repository/organization.repository';
import { FacilityOption } from '../../domain/model/emission-record.model';

/**
 * Anti-corruption layer between Emissions Management and Organization Management.
 * Emissions only reads the active organization and its active sites through
 * the published contract of the organization context.
 */
@Injectable({ providedIn: 'root' })
export class OrganizationContextService {
  private readonly organizationStore = inject(OrganizationStore);
  private readonly organizationRepository = inject(OrganizationRepository);

  currentOrganizationId(): number {
    return this.organizationStore.currentOrganizationId();
  }

  getFacilities(organizationId: number): Observable<FacilityOption[]> {
    return this.organizationRepository.getSites(organizationId).pipe(
      map(sites => sites
        .filter(site => site.organizationId === organizationId && site.active)
        .map(site => ({ id: String(site.id), name: site.name })))
    );
  }
}
