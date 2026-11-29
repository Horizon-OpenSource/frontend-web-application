/** Situation of a goal (US-24). */
export type GoalStatus = 'ACTIVE' | 'AT_RISK' | 'ACHIEVED';
/** Emissions measured by a goal: the total footprint or one scope. */
export type GoalIndicator = 'TOTAL_EMISSIONS' | 'SCOPE_1' | 'SCOPE_2' | 'SCOPE_3';
/** Execution state of an environmental initiative. */
export type InitiativeStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED';

export const GOAL_STATUSES: readonly GoalStatus[] = ['ACTIVE', 'AT_RISK', 'ACHIEVED'];
export const GOAL_INDICATORS: readonly GoalIndicator[] = ['TOTAL_EMISSIONS', 'SCOPE_1', 'SCOPE_2', 'SCOPE_3'];
export const INITIATIVE_STATUSES: readonly InitiativeStatus[] = ['PLANNED', 'IN_PROGRESS', 'COMPLETED'];

export interface EnvironmentalInitiative {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  /** Expected reduction in kgCO2e, when known. */
  readonly expectedReduction: number | null;
  readonly status: InitiativeStatus;
}

export interface ReductionPlan {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly responsible: string | null;
  /** Share of completed initiatives, or null when the plan has none (US-40). */
  readonly completionPercentage: number | null;
  readonly initiatives: readonly EnvironmentalInitiative[];
}

/** Progress measured with the latest official footprint of the organization (US-40). */
export interface GoalProgress {
  readonly period: string;
  readonly currentValue: number;
  readonly percentage: number;
}

/** Aggregate root: a reduction goal with its plans and initiatives. Values are in kgCO2e. */
export interface ReductionGoal {
  readonly id: string;
  readonly organizationId: number;
  readonly name: string;
  readonly indicator: GoalIndicator;
  readonly baselineValue: number;
  readonly targetValue: number;
  readonly unit: string;
  /** ISO date (YYYY-MM-DD). */
  readonly targetDate: string;
  readonly status: GoalStatus;
  /** Null while the organization has no calculated footprint. */
  readonly progress: GoalProgress | null;
  readonly plans: readonly ReductionPlan[];
}

export interface GoalInput {
  name: string;
  indicator: GoalIndicator;
  baselineValue: number;
  targetValue: number;
  targetDate: string;
}

export interface PlanInput {
  name: string;
  description: string;
  responsible: string;
}

export interface InitiativeInput {
  name: string;
  description: string;
  expectedReduction: number | null;
}
