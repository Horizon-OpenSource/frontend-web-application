import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { BACKEND_API_BASE_URL } from '../../shared/infrastructure/api/api.config';
import { ActivityDataItem } from '../domain/model/activity-data-item.model';
import { CalculationOutcome, PendingIssue } from '../domain/model/calculation-outcome.model';
import { EmissionFactor } from '../domain/model/emission-factor.entity';
import { FootprintCalculation, roundCo2e } from '../domain/model/footprint-calculation.entity';
import { FootprintScope } from '../domain/model/footprint-scope';
import { FootprintRepository } from '../domain/repository/footprint.repository';
import { FootprintOrganizationContext } from './acl/organization-context.service';

/** Activity data published by Emissions Management. */
export interface ActivityDataResource {
  id: string;
  emissionSourceId: string;
  sourceName: string;
  facilityName: string;
  scope: FootprintScope;
  period: string;
  quantity: number;
  unit: string;
}

export interface EmissionFactorResource {
  id: string;
  name: string;
  scope: FootprintScope;
  unit: string;
  value: number;
  source: string;
}

export interface FactorAssignmentResource {
  id: string;
  organizationId: number;
  activityDataId: string;
  emissionFactorId: string;
}

export interface CalculationItemResource {
  id: string;
  activityDataId: string;
  sourceName: string;
  scope: FootprintScope;
  quantity: number;
  unit: string;
  emissionFactorId: string;
  factorName: string;
  factorValue: number;
  emissions: number;
}

export interface FootprintCalculationResource {
  id: string;
  organizationId: string;
  period: string;
  calculatedAt: string;
  total: number;
  items: CalculationItemResource[];
}

/** Body of the 422 answer when a period cannot be calculated. */
interface IncompleteCalculationResource {
  period: string;
  pending: PendingIssue[];
}

/** Carbon Footprint Calculation repository backed by the Spring Boot RESTful Web Services. */
@Injectable()
export class FootprintBackendRepository extends FootprintRepository {
  private readonly http = inject(HttpClient);
  private readonly organization = inject(FootprintOrganizationContext);
  private readonly baseUrl = BACKEND_API_BASE_URL;

  async getActivityData(): Promise<ActivityDataItem[]> {
    const activities = await firstValueFrom(
      this.http.get<ActivityDataResource[]>(`${this.baseUrl}/activity-data`, { params: this.params() }),
    );
    return activities.map((activity) => ({
      id: activity.id,
      emissionSourceId: activity.emissionSourceId,
      sourceName: activity.sourceName,
      facilityName: activity.facilityName,
      scope: activity.scope,
      period: activity.period,
      quantity: Number(activity.quantity),
      unit: activity.unit,
    }));
  }

  async getEmissionFactors(): Promise<EmissionFactor[]> {
    const factors = await firstValueFrom(
      this.http.get<EmissionFactorResource[]>(`${this.baseUrl}/emission-factors`),
    );
    return factors.map((factor) => new EmissionFactor({ ...factor, value: Number(factor.value) }));
  }

  async getAssignments(): Promise<Record<string, string>> {
    const assignments = await firstValueFrom(
      this.http.get<FactorAssignmentResource[]>(`${this.baseUrl}/factor-assignments`, {
        params: this.params(),
      }),
    );
    return Object.fromEntries(
      assignments.map((assignment) => [assignment.activityDataId, assignment.emissionFactorId]),
    );
  }

  async saveAssignment(activityDataId: string, emissionFactorId: string | null): Promise<void> {
    const url = `${this.baseUrl}/factor-assignments/${encodeURIComponent(activityDataId)}`;
    if (emissionFactorId) {
      await firstValueFrom(
        this.http.put(url, { organizationId: this.organization.currentOrganizationId(), emissionFactorId }),
      );
      return;
    }
    try {
      await firstValueFrom(this.http.delete(url, { params: this.params() }));
    } catch (error) {
      // Nothing to remove when the record had no factor selected.
      if (!(error instanceof HttpErrorResponse && error.status === 404)) throw error;
    }
  }

  async getCalculations(): Promise<FootprintCalculation[]> {
    const calculations = await firstValueFrom(
      this.http.get<FootprintCalculationResource[]>(`${this.baseUrl}/footprint-calculations/latest`, {
        params: this.params(),
      }),
    );
    return calculations.flatMap(toCalculationItems);
  }

  async calculate(period: string): Promise<CalculationOutcome> {
    try {
      const calculation = await firstValueFrom(
        this.http.post<FootprintCalculationResource>(`${this.baseUrl}/footprint-calculations`, {
          organizationId: this.organization.currentOrganizationId(),
          period,
        }),
      );
      return {
        status: 'COMPLETED',
        period,
        calculations: toCalculationItems(calculation),
        total: roundCo2e(Number(calculation.total)),
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 422) {
        const body = error.error as IncompleteCalculationResource;
        return { status: 'INCOMPLETE', period, pending: body?.pending ?? [] };
      }
      throw error;
    }
  }

  private params(): { organizationId: number } {
    return { organizationId: this.organization.currentOrganizationId() };
  }
}

/** The UI shows one result per activity data record, so each backend item becomes one result. */
function toCalculationItems(calculation: FootprintCalculationResource): FootprintCalculation[] {
  return calculation.items.map(
    (item) =>
      new FootprintCalculation({
        id: item.id,
        activityDataId: item.activityDataId,
        emissionFactorId: item.emissionFactorId,
        sourceName: item.sourceName,
        factorName: item.factorName,
        scope: item.scope,
        period: calculation.period,
        quantity: Number(item.quantity),
        unit: item.unit,
        factorValue: Number(item.factorValue),
        resultValue: roundCo2e(Number(item.emissions)),
        calculatedAt: calculation.calculatedAt,
      }),
  );
}
