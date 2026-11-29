import { ActivityDataItem } from '../model/activity-data-item.model';
import { CalculationOutcome } from '../model/calculation-outcome.model';
import { EmissionFactor } from '../model/emission-factor.entity';
import { FootprintCalculation } from '../model/footprint-calculation.entity';

/**
 * Port used by the application layer. It is implemented by `FootprintBackendRepository`,
 * which consumes the Spring Boot RESTful Web Services of the active organization.
 */
export abstract class FootprintRepository {
  /** Activity data registered in Emissions Management. */
  abstract getActivityData(): Promise<ActivityDataItem[]>;
  abstract getEmissionFactors(): Promise<EmissionFactor[]>;
  /** Emission factor selected for each activity data record, keyed by activity data id. */
  abstract getAssignments(): Promise<Record<string, string>>;
  abstract saveAssignment(activityDataId: string, emissionFactorId: string | null): Promise<void>;
  /** Items of the latest calculation of each calculated period. */
  abstract getCalculations(): Promise<FootprintCalculation[]>;
  /**
   * Asks the backend to calculate a period. The result is COMPLETED with its items,
   * or INCOMPLETE with every pending item when the calculation cannot be done.
   */
  abstract calculate(period: string): Promise<CalculationOutcome>;
}
