import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { BACKEND_API_BASE_URL } from '../../shared/infrastructure/api/api.config';
import { EMISSION_SCOPES, EmissionScope } from '../domain/model/emission-scope';
import { EmissionSummary } from '../domain/model/emission-summary.entity';
import { GoalSnapshot, GoalStatus } from '../domain/model/goal-snapshot.entity';
import { Report, ReportType } from '../domain/model/report.entity';
import { ReportingPeriod } from '../domain/model/reporting-period.entity';
import { AnalyticsRepository } from '../domain/repository/analytics.repository';

type BackendScope = 'SCOPE_1' | 'SCOPE_2' | 'SCOPE_3';

interface OrganizationDto {
  id: number;
  name: string;
}

interface ScopeEmissionDto {
  scope: BackendScope;
  tonnes: number | null;
}

interface PeriodSummaryDto {
  period: string;
  hasData: boolean;
  total: number | null;
  scopes: ScopeEmissionDto[];
}

interface SustainabilityReportDto {
  id: number;
  organizationId: number;
  type: 'CONSOLIDATED' | 'PERIOD';
  period: string | null;
  totalTonnes: number;
  status: 'GENERATED' | 'DOWNLOADED';
  generatedAt: string;
}

interface ReductionGoalDto {
  id: string;
  organizationId: number;
  name: string;
  baselineValue: number;
  targetValue: number;
  targetDate: string;
  status: 'ACTIVE' | 'ACHIEVED' | 'AT_RISK';
  progress: {
    period: string;
    currentValue: number;
    percentage: number;
  } | null;
}

const BACKEND_SCOPES: Record<EmissionScope, BackendScope> = {
  scope1: 'SCOPE_1',
  scope2: 'SCOPE_2',
  scope3: 'SCOPE_3'
};

const GOAL_STATUSES: Record<ReductionGoalDto['status'], GoalStatus> = {
  ACTIVE: 'active',
  ACHIEVED: 'achieved',
  AT_RISK: 'atRisk'
};

/**
 * Spring Boot repository adapter for Analytics and Reports.
 *
 * @author Javier Tello Murga
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsBackendRepository extends AnalyticsRepository {

  private readonly http = inject(HttpClient);

  private readonly baseUrl =
    `${BACKEND_API_BASE_URL}/analytics`;

  async getOrganizationName(): Promise<string> {

    const organizationId =
      this.getCurrentOrganizationId();

    const organization = await firstValueFrom(
      this.http.get<OrganizationDto>(
        `${BACKEND_API_BASE_URL}/organizations/${organizationId}`
      )
    );

    return organization.name;
  }

  async getPeriods(): Promise<ReportingPeriod[]> {

    const summaries = await this.getSummaries();

    const periods = [
      ...new Set(summaries.map(summary => summary.periodId))
    ].sort();

    return periods.map(period =>
      new ReportingPeriod(
        period,
        period,
        `${period}-01`,
        this.lastDayOfMonth(period)
      )
    );
  }

  async getGoals(): Promise<GoalSnapshot[]> {

    const goals = await firstValueFrom(
      this.http.get<ReductionGoalDto[]>(
        `${BACKEND_API_BASE_URL}/reduction-goals`,
        {
          params: {
            organizationId: this.getCurrentOrganizationId()
          }
        }
      )
    );

    return goals.map(goal => {

      const targetReductionPercent =
        goal.baselineValue > 0
          ? Math.round(
          ((goal.baselineValue - goal.targetValue)
            / goal.baselineValue) * 10000
        ) / 100
          : 0;

      return new GoalSnapshot(
        goal.id,
        goal.name,
        targetReductionPercent,
        goal.progress?.percentage ?? null,
        goal.targetDate,
        GOAL_STATUSES[goal.status]
      );
    });
  }

  async getSummaries(): Promise<EmissionSummary[]> {

    const summaries = await firstValueFrom(
      this.http.get<PeriodSummaryDto[]>(
        `${this.baseUrl}/summary`,
        {
          params: {
            organizationId: this.getCurrentOrganizationId()
          }
        }
      )
    );

    return summaries.map(summary =>
      new EmissionSummary(
        summary.period,
        EMISSION_SCOPES.map(scope => ({
          scope,
          tonnesCo2e:
            summary.scopes.find(
              item => item.scope === BACKEND_SCOPES[scope]
            )?.tonnes ?? null
        }))
      )
    );
  }

  async getReports(): Promise<Report[]> {

    const reports = await firstValueFrom(
      this.http.get<SustainabilityReportDto[]>(
        `${this.baseUrl}/reports`,
        {
          params: {
            organizationId: this.getCurrentOrganizationId()
          }
        }
      )
    );

    return reports.map(report =>
      this.toReport(report)
    );
  }

  async createReport(
    type: ReportType,
    periodId: string
  ): Promise<Report> {

    const organizationId =
      this.getCurrentOrganizationId();

    const created = await firstValueFrom(
      type === 'consolidated'
        ? this.http.post<SustainabilityReportDto>(
          `${this.baseUrl}/reports/consolidated`,
          { organizationId }
        )
        : this.http.post<SustainabilityReportDto>(
          `${this.baseUrl}/reports/period`,
          {
            organizationId,
            period: periodId
          }
        )
    );

    return this.toReport(created);
  }

  override async downloadReportCsv(
    reportId: string
  ): Promise<string> {

    return firstValueFrom(
      this.http.get(
        `${this.baseUrl}/reports/${encodeURIComponent(reportId)}/download`,
        {
          responseType: 'text'
        }
      )
    );
  }

  private toReport(
    report: SustainabilityReportDto
  ): Report {

    const type: ReportType =
      report.type === 'CONSOLIDATED'
        ? 'consolidated'
        : 'period';

    const periodId =
      report.period ?? 'ALL';

    const periodSlug =
      report.period ?? 'all-periods';

    return new Report(
      String(report.id),
      `ecotrack-${periodSlug}-${type}-report`,
      type,
      periodId,
      report.generatedAt,
      'available',
      report.totalTonnes
    );
  }

  private lastDayOfMonth(
    period: string
  ): string {

    const [year, month] =
      period.split('-').map(Number);

    const date = new Date(
      Date.UTC(year, month, 0)
    );

    return `${period}-${String(
      date.getUTCDate()
    ).padStart(2, '0')}`;
  }

  private getCurrentOrganizationId(): number {

    const organizationId = Number(
      localStorage.getItem(
        'ecotrack.currentOrganizationId'
      )
    );

    if (!Number.isInteger(organizationId) || organizationId <= 0) {
      throw new Error('Organization context is required');
    }

    return organizationId;
  }
}
