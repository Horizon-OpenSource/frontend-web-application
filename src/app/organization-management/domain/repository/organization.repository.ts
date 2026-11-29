import { Observable } from 'rxjs';

import { Organization } from '../model/organization.entity';
import { Site } from '../model/site.entity';
import { BusinessUnit } from '../model/business-unit.entity';
import { OrganizationActivity } from '../model/organization-activity.entity';

/**
 * Repository contract for Organization Management.
 *
 * @author Javier Tello Murga
 */
export abstract class OrganizationRepository {

  abstract getOrganization(
    id: number
  ): Observable<Organization>;

  abstract createOrganization(
    organization: Omit<Organization, 'id'>
  ): Observable<Organization>;

  abstract updateOrganization(
    id: number,
    changes: Partial<Organization>
  ): Observable<Organization>;

  abstract getSites(
    organizationId: number
  ): Observable<Site[]>;

  abstract createSite(
    site: Omit<Site, 'id'>
  ): Observable<Site>;

  abstract updateSite(
    id: number,
    changes: Partial<Site>,
    organizationId: number
  ): Observable<Site>;

  abstract deleteSite(
    id: number,
    organizationId: number
  ): Observable<void>;

  abstract getBusinessUnits(
    organizationId: number
  ): Observable<BusinessUnit[]>;

  abstract createBusinessUnit(
    unit: Omit<BusinessUnit, 'id'>
  ): Observable<BusinessUnit>;

  abstract updateBusinessUnit(
    id: number,
    changes: Partial<BusinessUnit>,
    organizationId: number
  ): Observable<BusinessUnit>;

  abstract deleteBusinessUnit(
    id: number,
    organizationId: number
  ): Observable<void>;

  abstract getActivities(
    organizationId: number
  ): Observable<OrganizationActivity[]>;
}
