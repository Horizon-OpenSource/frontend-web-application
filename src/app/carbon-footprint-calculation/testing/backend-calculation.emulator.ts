import { ActivityDataItem } from '../domain/model/activity-data-item.model';
import {
  CalculationOutcome,
  PendingIssue,
} from '../domain/model/calculation-outcome.model';
import { EmissionFactor } from '../domain/model/emission-factor.entity';
import { FootprintCalculation, roundCo2e } from '../domain/model/footprint-calculation.entity';
import { assessActivity, FactorAssignments } from '../domain/service/footprint-calculator';

/**
 * Test double of the official calculation, which runs in the Spring Boot backend
 * (POST /api/v1/footprint-calculations). It follows the same all-or-nothing rules so the
 * store and page can be tested without the API.
 */
export interface CalculationContext {
  readonly calculatedAt: string;
  readonly newId: () => string;
}

/**
 * Calculates the carbon footprint of a reporting period.
 * The calculation is all-or-nothing: if any record lacks information or a valid factor,
 * nothing is calculated and every pending item is reported.
 */
export function emulateBackendCalculation(
  period: string,
  activities: readonly ActivityDataItem[],
  assignments: FactorAssignments,
  factors: readonly EmissionFactor[],
  context: CalculationContext,
): CalculationOutcome {
  const periodActivities = activities.filter((activity) => activity.period === period);
  if (!periodActivities.length) {
    return { status: 'INCOMPLETE', period, pending: [{ reason: 'NO_ACTIVITY_DATA' }] };
  }

  const factorById = new Map(factors.map((factor) => [factor.id, factor]));
  const pending: PendingIssue[] = [];
  const ready: { activity: ActivityDataItem; factor: EmissionFactor }[] = [];

  for (const activity of periodActivities) {
    const factor = factorById.get(assignments[activity.id] ?? '') ?? null;
    const reason = assessActivity(activity, factor);
    if (reason) {
      pending.push({ reason, activityDataId: activity.id, sourceName: activity.sourceName });
    } else if (factor) {
      ready.push({ activity, factor });
    }
  }

  if (pending.length) {
    return { status: 'INCOMPLETE', period, pending };
  }

  const calculations = ready.map(
    ({ activity, factor }) =>
      new FootprintCalculation({
        id: context.newId(),
        activityDataId: activity.id,
        emissionFactorId: factor.id,
        sourceName: activity.sourceName,
        factorName: factor.name,
        scope: activity.scope,
        period,
        quantity: activity.quantity,
        unit: activity.unit,
        factorValue: factor.value,
        resultValue: roundCo2e(activity.quantity * factor.value),
        calculatedAt: context.calculatedAt,
      }),
  );

  return {
    status: 'COMPLETED',
    period,
    calculations,
    total: roundCo2e(calculations.reduce((sum, calculation) => sum + calculation.resultValue, 0)),
  };
}
