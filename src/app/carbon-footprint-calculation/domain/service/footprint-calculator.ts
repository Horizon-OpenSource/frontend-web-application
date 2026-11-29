import { ActivityDataItem } from '../model/activity-data-item.model';
import { PendingReason } from '../model/calculation-outcome.model';
import { EmissionFactor } from '../model/emission-factor.entity';

/** Emission factor chosen for each activity data record, keyed by activity data id. */
export type FactorAssignments = Readonly<Record<string, string>>;

/**
 * Explains why an activity data record cannot be calculated with the given factor.
 * Returns null when the record is ready to be calculated.
 */
export function assessActivity(
  activity: ActivityDataItem,
  factor: EmissionFactor | null | undefined,
): PendingReason | null {
  if (!Number.isFinite(activity.quantity) || activity.quantity <= 0 || !activity.unit.trim()) {
    return 'MISSING_INFORMATION';
  }
  if (!factor) {
    return 'MISSING_FACTOR';
  }
  if (!factor.isCompatibleWith(activity)) {
    return 'INCOMPATIBLE_FACTOR';
  }
  return null;
}
