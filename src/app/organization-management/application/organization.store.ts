import {
  computed,
  inject,
  Injectable,
  signal
} from '@angular/core';

import {
  Observable,
  forkJoin,
  tap
} from 'rxjs';

import {
  OrganizationRepository
} from '../domain/repository/organization.repository';

import { Organization } from '../domain/model/organization.entity';
import { OrganizationActivity } from '../domain/model/organization-activity.entity';
import { Site } from '../domain/model/site.entity';
import { BusinessUnit } from '../domain/model/business-unit.entity';

/**
 * Application store for Organization Management.
 *
 * @author Javier Tello Murga
 */
@Injectable({
  providedIn: 'root'
})
export class OrganizationStore {

  private readonly organizationRepository =
    inject(OrganizationRepository);

  private readonly organizationStorageKey =
    'ecotrack.currentOrganizationId';

  readonly organization =
    signal<Organization | null>(null);

  readonly sites = signal<Site[]>([]);

  readonly businessUnits =
    signal<BusinessUnit[]>([]);

  readonly activities =
    signal<OrganizationActivity[]>([]);

  readonly loading = signal(false);

  readonly error = signal(false);

  readonly currentOrganizationId =
    signal(this.getStoredOrganizationId());

  readonly registeredSites = computed(
    () => this.sites().length
  );

  readonly registeredBusinessUnits = computed(
    () => this.businessUnits().length
  );

  // Organization Overview

  loadOverview(
    organizationId: number = this.currentOrganizationId()
  ): void {

    this.setCurrentOrganizationId(organizationId);

    this.loading.set(true);
    this.error.set(false);

    forkJoin({
      organization:
        this.organizationRepository
          .getOrganization(organizationId),

      sites:
        this.organizationRepository
          .getSites(organizationId),

      businessUnits:
        this.organizationRepository
          .getBusinessUnits(organizationId),

      activities:
        this.organizationRepository
          .getActivities(organizationId)
    }).subscribe({

      next: data => {

        if (this.currentOrganizationId() !== organizationId) {
          return;
        }

        this.organization.set(data.organization);
        this.sites.set(data.sites);
        this.businessUnits.set(data.businessUnits);

        this.activities.set(
          this.sortActivities(data.activities)
        );

        this.loading.set(false);
      },

      error: () => {
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }

  // Organization Management

  createOrganization(
    organization: Omit<Organization, 'id'>
  ): Observable<Organization> {

    return this.organizationRepository
      .createOrganization(organization)
      .pipe(
        tap(createdOrganization => {

          this.setCurrentOrganizationId(
            createdOrganization.id
          );

          this.organization.set(createdOrganization);

          this.sites.set([]);
          this.businessUnits.set([]);
          this.activities.set([]);

          this.loadActivities(
            createdOrganization.id
          );
        })
      );
  }

  updateOrganization(
    changes: Partial<Organization>
  ): Observable<Organization> {

    const organizationId =
      this.currentOrganizationId();

    return this.organizationRepository
      .updateOrganization(
        organizationId,
        changes
      )
      .pipe(
        tap(updatedOrganization => {

          if (this.currentOrganizationId() !== organizationId) {
            return;
          }

          this.organization.set(
            updatedOrganization
          );

          this.loadActivities(organizationId);
        })
      );
  }

  // Site Management

  loadSites(
    organizationId: number = this.currentOrganizationId()
  ): void {

    this.loading.set(true);
    this.error.set(false);

    this.organizationRepository
      .getSites(organizationId)
      .subscribe({

        next: sites => {

          if (this.currentOrganizationId() === organizationId) {
            this.sites.set(sites);
          }

          this.loading.set(false);
        },

        error: () => {
          this.error.set(true);
          this.loading.set(false);
        }
      });
  }

  createSite(
    site: Omit<Site, 'id'>
  ): Observable<Site> {

    return this.organizationRepository
      .createSite(site)
      .pipe(
        tap(createdSite => {

          if (
            this.currentOrganizationId() !==
            createdSite.organizationId
          ) {
            return;
          }

          this.sites.update(
            sites => [...sites, createdSite]
          );

          this.loadActivities(
            createdSite.organizationId
          );
        })
      );
  }

  updateSite(
    id: number,
    changes: Partial<Site>
  ): Observable<Site> {

    const organizationId =
      this.currentOrganizationId();

    return this.organizationRepository
      .updateSite(
        id,
        changes,
        organizationId
      )
      .pipe(
        tap(updatedSite => {

          if (this.currentOrganizationId() !== organizationId) {
            return;
          }

          this.sites.update(
            sites => sites.map(
              site => site.id === id
                ? updatedSite
                : site
            )
          );

          this.loadActivities(organizationId);
        })
      );
  }

  deleteSite(
    id: number
  ): Observable<void> {

    const organizationId =
      this.currentOrganizationId();

    return this.organizationRepository
      .deleteSite(
        id,
        organizationId
      )
      .pipe(
        tap(() => {

          if (this.currentOrganizationId() !== organizationId) {
            return;
          }

          this.sites.update(
            sites => sites.filter(
              site => site.id !== id
            )
          );

          this.loadActivities(organizationId);
        })
      );
  }

  // Business Unit Management

  loadBusinessUnits(
    organizationId: number = this.currentOrganizationId()
  ): void {

    this.loading.set(true);
    this.error.set(false);

    this.organizationRepository
      .getBusinessUnits(organizationId)
      .subscribe({

        next: businessUnits => {

          if (this.currentOrganizationId() === organizationId) {
            this.businessUnits.set(businessUnits);
          }

          this.loading.set(false);
        },

        error: () => {
          this.error.set(true);
          this.loading.set(false);
        }
      });
  }

  createBusinessUnit(
    businessUnit: Omit<BusinessUnit, 'id'>
  ): Observable<BusinessUnit> {

    return this.organizationRepository
      .createBusinessUnit(businessUnit)
      .pipe(
        tap(createdBusinessUnit => {

          if (
            this.currentOrganizationId() !==
            createdBusinessUnit.organizationId
          ) {
            return;
          }

          this.businessUnits.update(
            units => [...units, createdBusinessUnit]
          );

          this.loadActivities(
            createdBusinessUnit.organizationId
          );
        })
      );
  }

  updateBusinessUnit(
    id: number,
    changes: Partial<BusinessUnit>
  ): Observable<BusinessUnit> {

    const organizationId =
      this.currentOrganizationId();

    return this.organizationRepository
      .updateBusinessUnit(
        id,
        changes,
        organizationId
      )
      .pipe(
        tap(updatedBusinessUnit => {

          if (this.currentOrganizationId() !== organizationId) {
            return;
          }

          this.businessUnits.update(
            units => units.map(
              unit => unit.id === id
                ? updatedBusinessUnit
                : unit
            )
          );

          this.loadActivities(organizationId);
        })
      );
  }

  deleteBusinessUnit(
    id: number
  ): Observable<void> {

    const organizationId =
      this.currentOrganizationId();

    return this.organizationRepository
      .deleteBusinessUnit(
        id,
        organizationId
      )
      .pipe(
        tap(() => {

          if (this.currentOrganizationId() !== organizationId) {
            return;
          }

          this.businessUnits.update(
            units => units.filter(
              unit => unit.id !== id
            )
          );

          this.loadActivities(organizationId);
        })
      );
  }

  // Activity History

  loadActivities(
    organizationId: number = this.currentOrganizationId()
  ): void {

    this.organizationRepository
      .getActivities(organizationId)
      .subscribe({

        next: activities => {

          if (this.currentOrganizationId() === organizationId) {
            this.activities.set(
              this.sortActivities(activities)
            );
          }
        },

        error: error => {
          console.error(
            'Unable to load organization activities',
            error
          );
        }
      });
  }

  private sortActivities(
    activities: OrganizationActivity[]
  ): OrganizationActivity[] {

    return [...activities].sort(
      (a, b) =>
        Date.parse(b.occurredAt) -
        Date.parse(a.occurredAt)
    );
  }

  // Organization Context

  private setCurrentOrganizationId(
    id: number
  ): void {

    this.currentOrganizationId.set(id);

    localStorage.setItem(
      this.organizationStorageKey,
      String(id)
    );
  }

  private getStoredOrganizationId(): number {

    const storedValue = localStorage.getItem(
      this.organizationStorageKey
    );

    const organizationId = Number(storedValue);

    return Number.isInteger(organizationId)
    && organizationId > 0
      ? organizationId
      : 1;
  }
}
