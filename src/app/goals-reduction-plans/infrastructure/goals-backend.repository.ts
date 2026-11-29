import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { BACKEND_API_BASE_URL } from '../../shared/infrastructure/api/api.config';
import {
  GoalInput,
  GoalStatus,
  InitiativeInput,
  InitiativeStatus,
  PlanInput,
  ReductionGoal
} from '../domain/model/reduction-goal.model';
import { GoalsRepository } from '../domain/repository/goals.repository';

/** Reduction goal as returned by the Spring Boot API (decimals may arrive as numbers or strings). */
export interface ReductionGoalResource extends Omit<ReductionGoal, 'baselineValue' | 'targetValue' | 'progress' | 'plans'> {
  baselineValue: number | string;
  targetValue: number | string;
  progress: { period: string; currentValue: number | string; percentage: number | string } | null;
  plans: {
    id: string;
    name: string;
    description: string | null;
    responsible: string | null;
    completionPercentage: number | string | null;
    initiatives: {
      id: string;
      name: string;
      description: string | null;
      expectedReduction: number | string | null;
      status: InitiativeStatus;
    }[];
  }[];
}

/** Goals and Reduction Plans repository backed by the Spring Boot RESTful Web Services. */
@Injectable({ providedIn: 'root' })
export class GoalsBackendRepository extends GoalsRepository {
  private readonly http = inject(HttpClient);
  private readonly url = `${BACKEND_API_BASE_URL}/reduction-goals`;

  getAll(organizationId: number): Observable<ReductionGoal[]> {
    return this.http.get<ReductionGoalResource[]>(this.url, { params: { organizationId } })
      .pipe(map(goals => goals.map(toGoal)));
  }

  create(organizationId: number, input: GoalInput): Observable<ReductionGoal> {
    return this.http.post<ReductionGoalResource>(this.url, { organizationId, ...input }).pipe(map(toGoal));
  }

  update(goalId: string, input: GoalInput): Observable<ReductionGoal> {
    return this.http.put<ReductionGoalResource>(`${this.url}/${goalId}`, input).pipe(map(toGoal));
  }

  updateStatus(goalId: string, status: GoalStatus): Observable<ReductionGoal> {
    return this.http.patch<ReductionGoalResource>(`${this.url}/${goalId}/status`, { status }).pipe(map(toGoal));
  }

  delete(goalId: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${goalId}`);
  }

  createPlan(goalId: string, input: PlanInput): Observable<ReductionGoal> {
    return this.http.post<ReductionGoalResource>(`${this.url}/${goalId}/plans`, input).pipe(map(toGoal));
  }

  deletePlan(goalId: string, planId: string): Observable<ReductionGoal> {
    return this.http.delete<ReductionGoalResource>(`${this.url}/${goalId}/plans/${planId}`).pipe(map(toGoal));
  }

  registerInitiative(goalId: string, planId: string, input: InitiativeInput): Observable<ReductionGoal> {
    return this.http.post<ReductionGoalResource>(`${this.url}/${goalId}/plans/${planId}/initiatives`, input)
      .pipe(map(toGoal));
  }

  updateInitiativeStatus(goalId: string, planId: string, initiativeId: string,
                         status: InitiativeStatus): Observable<ReductionGoal> {
    return this.http.patch<ReductionGoalResource>(
      `${this.url}/${goalId}/plans/${planId}/initiatives/${initiativeId}/status`, { status }).pipe(map(toGoal));
  }

  deleteInitiative(goalId: string, planId: string, initiativeId: string): Observable<ReductionGoal> {
    return this.http.delete<ReductionGoalResource>(
      `${this.url}/${goalId}/plans/${planId}/initiatives/${initiativeId}`).pipe(map(toGoal));
  }
}

function toNumber(value: number | string): number;
function toNumber(value: number | string | null): number | null;
function toNumber(value: number | string | null): number | null {
  return value === null || value === undefined ? null : Number(value);
}

function toGoal(resource: ReductionGoalResource): ReductionGoal {
  return {
    ...resource,
    baselineValue: toNumber(resource.baselineValue),
    targetValue: toNumber(resource.targetValue),
    progress: resource.progress ? {
      period: resource.progress.period,
      currentValue: toNumber(resource.progress.currentValue),
      percentage: toNumber(resource.progress.percentage)
    } : null,
    plans: resource.plans.map(plan => ({
      ...plan,
      completionPercentage: toNumber(plan.completionPercentage),
      initiatives: plan.initiatives.map(initiative => ({
        ...initiative,
        expectedReduction: toNumber(initiative.expectedReduction)
      }))
    }))
  };
}
