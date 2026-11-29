import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import {
  GoalInput,
  GoalStatus,
  InitiativeInput,
  InitiativeStatus,
  PlanInput,
  ReductionGoal
} from '../domain/model/reduction-goal.model';
import { GoalsRepository } from '../domain/repository/goals.repository';
import { GoalsOrganizationContext } from '../infrastructure/acl/organization-context.service';

/** Application state of Goals and Reduction Plans (US-21 to US-25, US-38 to US-40). */
@Injectable({ providedIn: 'root' })
export class GoalsStore {
  private readonly repository = inject(GoalsRepository);
  private readonly organization = inject(GoalsOrganizationContext);

  private readonly goalsSignal = signal<ReductionGoal[]>([]);
  private readonly statusFilterSignal = signal<GoalStatus | 'ALL'>('ALL');

  readonly goals = this.goalsSignal.asReadonly();
  readonly statusFilter = this.statusFilterSignal.asReadonly();
  readonly filteredGoals = computed(() => {
    const status = this.statusFilterSignal();
    return status === 'ALL' ? this.goalsSignal() : this.goalsSignal().filter(goal => goal.status === status);
  });
  readonly totalGoals = computed(() => this.goalsSignal().length);
  readonly activeCount = computed(() => this.countByStatus('ACTIVE'));
  readonly atRiskCount = computed(() => this.countByStatus('AT_RISK'));
  readonly achievedCount = computed(() => this.countByStatus('ACHIEVED'));

  load(): Observable<ReductionGoal[]> {
    return this.repository.getAll(this.organization.currentOrganizationId())
      .pipe(tap(goals => this.goalsSignal.set(goals)));
  }

  setStatusFilter(status: GoalStatus | 'ALL'): void {
    this.statusFilterSignal.set(status);
  }

  create(input: GoalInput): Observable<ReductionGoal> {
    return this.repository.create(this.organization.currentOrganizationId(), input)
      .pipe(tap(goal => this.goalsSignal.update(goals => [...goals, goal])));
  }

  update(goalId: string, input: GoalInput): Observable<ReductionGoal> {
    return this.repository.update(goalId, input).pipe(tap(goal => this.replace(goal)));
  }

  updateStatus(goalId: string, status: GoalStatus): Observable<ReductionGoal> {
    return this.repository.updateStatus(goalId, status).pipe(tap(goal => this.replace(goal)));
  }

  delete(goalId: string): Observable<void> {
    return this.repository.delete(goalId)
      .pipe(tap(() => this.goalsSignal.update(goals => goals.filter(goal => goal.id !== goalId))));
  }

  createPlan(goalId: string, input: PlanInput): Observable<ReductionGoal> {
    return this.repository.createPlan(goalId, input).pipe(tap(goal => this.replace(goal)));
  }

  deletePlan(goalId: string, planId: string): Observable<ReductionGoal> {
    return this.repository.deletePlan(goalId, planId).pipe(tap(goal => this.replace(goal)));
  }

  registerInitiative(goalId: string, planId: string, input: InitiativeInput): Observable<ReductionGoal> {
    return this.repository.registerInitiative(goalId, planId, input).pipe(tap(goal => this.replace(goal)));
  }

  updateInitiativeStatus(goalId: string, planId: string, initiativeId: string,
                         status: InitiativeStatus): Observable<ReductionGoal> {
    return this.repository.updateInitiativeStatus(goalId, planId, initiativeId, status)
      .pipe(tap(goal => this.replace(goal)));
  }

  deleteInitiative(goalId: string, planId: string, initiativeId: string): Observable<ReductionGoal> {
    return this.repository.deleteInitiative(goalId, planId, initiativeId).pipe(tap(goal => this.replace(goal)));
  }

  private replace(updated: ReductionGoal): void {
    this.goalsSignal.update(goals => goals.map(goal => goal.id === updated.id ? updated : goal));
  }

  private countByStatus(status: GoalStatus): number {
    return this.goalsSignal().filter(goal => goal.status === status).length;
  }
}
