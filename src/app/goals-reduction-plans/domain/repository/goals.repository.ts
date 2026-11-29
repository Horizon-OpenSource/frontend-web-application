import { Observable } from 'rxjs';

import {
  GoalInput,
  GoalStatus,
  InitiativeInput,
  InitiativeStatus,
  PlanInput,
  ReductionGoal
} from '../model/reduction-goal.model';

/**
 * Repository contract of Goals and Reduction Plans. Plans and initiatives belong to the goal
 * aggregate, so every change returns the updated goal.
 */
export abstract class GoalsRepository {
  abstract getAll(organizationId: number): Observable<ReductionGoal[]>;
  abstract create(organizationId: number, input: GoalInput): Observable<ReductionGoal>;
  abstract update(goalId: string, input: GoalInput): Observable<ReductionGoal>;
  abstract updateStatus(goalId: string, status: GoalStatus): Observable<ReductionGoal>;
  abstract delete(goalId: string): Observable<void>;
  abstract createPlan(goalId: string, input: PlanInput): Observable<ReductionGoal>;
  abstract deletePlan(goalId: string, planId: string): Observable<ReductionGoal>;
  abstract registerInitiative(goalId: string, planId: string, input: InitiativeInput): Observable<ReductionGoal>;
  abstract updateInitiativeStatus(goalId: string, planId: string, initiativeId: string,
                                  status: InitiativeStatus): Observable<ReductionGoal>;
  abstract deleteInitiative(goalId: string, planId: string, initiativeId: string): Observable<ReductionGoal>;
}
