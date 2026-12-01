import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap } from 'rxjs';

import {
  BACKEND_API_BASE_URL
} from '../../shared/infrastructure/api/api.config';

import {
  OrganizationRepository
} from '../domain/repository/organization.repository';

import { Organization } from '../domain/model/organization.entity';
import { Site } from '../domain/model/site.entity';
import { BusinessUnit } from '../domain/model/business-unit.entity';
import { OrganizationActivity } from '../domain/model/organization-activity.entity';

/**
 * Spring Boot repository adapter for Organization Management.
 *
 * @author Javier Tello Murga
 */
@Injectable({ providedIn: 'root' })
export class OrganizationBackendRepository
  extends OrganizationRepository {

  private readonly http = inject(HttpClient);

  private readonly baseUrl =
    `${BACKEND_API_BASE_URL}/organizations`;

  // Organization Management

  createOrganization(
    organization: Omit<Organization, 'id'>
  ): Observable<Organization> {

    return this.http.post<Organization>(
      this.baseUrl,
      organization
    );
  }

  getOrganization(
    id: number
  ): Observable<Organization> {

    return this.http.get<Organization>(
      `${this.baseUrl}/${id}`
    );
  }

  updateOrganization(
    id: number,
    changes: Partial<Organization>
  ): Observable<Organization> {

    if (changes.plan !== undefined) {
      return this.http.patch<Organization>(`${this.baseUrl}/${id}/plan`, { plan: changes.plan });
    }

    return this.http.patch<Organization>(
      `${this.baseUrl}/${id}`,
      changes
    );
  }

  // Site Management

  getSites(
    organizationId: number
  ): Observable<Site[]> {

    return this.http.get<Site[]>(
      `${this.baseUrl}/${organizationId}/sites`
    );
  }

  createSite(
    site: Omit<Site, 'id'>
  ): Observable<Site> {

    const request = {
      name: site.name,
      location: site.location,
      active: site.active
    };

    return this.http.post<Site>(
      `${this.baseUrl}/${site.organizationId}/sites`,
      request
    );
  }

  updateSite(
    id: number,
    changes: Partial<Site>,
    organizationId: number
  ): Observable<Site> {

    const url =
      `${this.baseUrl}/${organizationId}/sites/${id}`;

    return this.http.get<Site>(url).pipe(
      switchMap(current => {

        const request = {
          name: changes.name ?? current.name,
          location: changes.location ?? current.location,
          active: changes.active ?? current.active
        };

        return this.http.put<Site>(
          url,
          request
        );
      })
    );
  }

  deleteSite(
    id: number,
    organizationId: number
  ): Observable<void> {

    return this.http.delete<void>(
      `${this.baseUrl}/${organizationId}/sites/${id}`
    );
  }

  // Business Unit Management

  getBusinessUnits(
    organizationId: number
  ): Observable<BusinessUnit[]> {

    return this.http.get<BusinessUnit[]>(
      `${this.baseUrl}/${organizationId}/business-units`
    );
  }

  createBusinessUnit(
    unit: Omit<BusinessUnit, 'id'>
  ): Observable<BusinessUnit> {

    const request = {
      siteId: unit.siteId,
      name: unit.name,
      code: unit.code,
      responsible: unit.responsible,
      description: unit.description,
      active: unit.active
    };

    return this.http.post<BusinessUnit>(
      `${this.baseUrl}/${unit.organizationId}/business-units`,
      request
    );
  }

  updateBusinessUnit(
    id: number,
    changes: Partial<BusinessUnit>,
    organizationId: number
  ): Observable<BusinessUnit> {

    const url =
      `${this.baseUrl}/${organizationId}/business-units/${id}`;

    return this.http.get<BusinessUnit>(url).pipe(
      switchMap(current => {

        const request = {
          siteId: changes.siteId ?? current.siteId,
          name: changes.name ?? current.name,
          code: changes.code ?? current.code,
          responsible:
            changes.responsible ?? current.responsible,
          description:
            changes.description ?? current.description,
          active: changes.active ?? current.active
        };

        return this.http.put<BusinessUnit>(
          url,
          request
        );
      })
    );
  }

  deleteBusinessUnit(
    id: number,
    organizationId: number
  ): Observable<void> {

    return this.http.delete<void>(
      `${this.baseUrl}/${organizationId}/business-units/${id}`
    );
  }

  // Organization Activity History

  getActivities(
    organizationId: number
  ): Observable<OrganizationActivity[]> {

    return this.http.get<OrganizationActivity[]>(
      `${this.baseUrl}/${organizationId}/activities`
    );
  }
}
