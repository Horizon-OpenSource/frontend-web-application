import { Observable, of, throwError } from 'rxjs';

import {
  GoalInput,
  GoalStatus,
  InitiativeInput,
  InitiativeStatus,
  PlanInput,
  ReductionGoal
} from '../domain/model/reduction-goal.model';
import { GoalsRepository } from '../domain/repository/goals.repository';

/** In-memory test double of the repository contract (no API, no browser storage). Only for tests. */
export class InMemoryGoalsRepository extends GoalsRepository {
  private goals: ReductionGoal[] = [];
  private sequence = 0;

  constructor() {
    super();
    this.goals = [
      this.goal(1, 'Reduce total emissions', 'ACTIVE', { period: '2026-10', currentValue: 900, percentage: 50 }),
      this.goal(1, 'Cut scope 2 electricity', 'AT_RISK', null),
      this.goal(2, 'Other organization goal', 'ACTIVE', null)
    ];
  }

  getAll(organizationId: number): Observable<ReductionGoal[]> {
    return of(this.goals.filter(goal => goal.organizationId === organizationId));
  }

  create(organizationId: number, input: GoalInput): Observable<ReductionGoal> {
    if (input.targetValue >= input.baselineValue) return throwError(() => new Error('targetValue must be lower'));
    const goal = { ...this.goal(organizationId, input.name, 'ACTIVE', null), ...input };
    this.goals.push(goal);
    return of(goal);
  }

  update(goalId: string, input: GoalInput): Observable<ReductionGoal> {
    return this.change(goalId, goal => ({ ...goal, ...input }));
  }

  updateStatus(goalId: string, status: GoalStatus): Observable<ReductionGoal> {
    return this.change(goalId, goal => ({ ...goal, status }));
  }

  delete(goalId: string): Observable<void> {
    this.goals = this.goals.filter(goal => goal.id !== goalId);
    return of(undefined);
  }

  createPlan(goalId: string, input: PlanInput): Observable<ReductionGoal> {
    return this.change(goalId, goal => ({
      ...goal,
      plans: [...goal.plans, { id: `plan-${++this.sequence}`, ...input, completionPercentage: null, initiatives: [] }]
    }));
  }

  deletePlan(goalId: string, planId: string): Observable<ReductionGoal> {
    return this.change(goalId, goal => ({ ...goal, plans: goal.plans.filter(plan => plan.id !== planId) }));
  }

  registerInitiative(goalId: string, planId: string, input: InitiativeInput): Observable<ReductionGoal> {
    return this.change(goalId, goal => ({
      ...goal,
      plans: goal.plans.map(plan => plan.id !== planId ? plan : {
        ...plan,
        completionPercentage: 0,
        initiatives: [...plan.initiatives, { id: `ini-${++this.sequence}`, ...input, status: 'PLANNED' as InitiativeStatus }]
      })
    }));
  }

  updateInitiativeStatus(goalId: string, planId: string, initiativeId: string,
                         status: InitiativeStatus): Observable<ReductionGoal> {
    return this.change(goalId, goal => ({
      ...goal,
      plans: goal.plans.map(plan => plan.id !== planId ? plan : {
        ...plan,
        initiatives: plan.initiatives.map(item => item.id === initiativeId ? { ...item, status } : item)
      })
    }));
  }

  deleteInitiative(goalId: string, planId: string, initiativeId: string): Observable<ReductionGoal> {
    return this.change(goalId, goal => ({
      ...goal,
      plans: goal.plans.map(plan => plan.id !== planId ? plan : {
        ...plan, initiatives: plan.initiatives.filter(item => item.id !== initiativeId)
      })
    }));
  }

  private change(goalId: string, update: (goal: ReductionGoal) => ReductionGoal): Observable<ReductionGoal> {
    const current = this.goals.find(goal => goal.id === goalId);
    if (!current) return throwError(() => new Error('Reduction goal not found'));
    const updated = update(current);
    this.goals = this.goals.map(goal => goal.id === goalId ? updated : goal);
    return of(updated);
  }

  private goal(organizationId: number, name: string, status: GoalStatus,
               progress: ReductionGoal['progress']): ReductionGoal {
    return {
      id: `goal-${++this.sequence}`, organizationId, name, indicator: 'TOTAL_EMISSIONS', baselineValue: 1000,
      targetValue: 800, unit: 'kgCO2e', targetDate: '2027-12-31', status, progress, plans: []
    };
  }
}
