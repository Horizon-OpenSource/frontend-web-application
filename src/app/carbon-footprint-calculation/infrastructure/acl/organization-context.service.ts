import { inject, Injectable } from '@angular/core';

import { OrganizationStore } from '../../../organization-management/application/organization.store';

/**
 * Anti-corruption layer between Carbon Footprint Calculation and Organization Management.
 * It only exposes the active organization, which scopes every request of this bounded context.
 */
@Injectable({ providedIn: 'root' })
export class FootprintOrganizationContext {
  private readonly organizationStore = inject(OrganizationStore);

  currentOrganizationId(): number {
    return this.organizationStore.currentOrganizationId();
  }
}
