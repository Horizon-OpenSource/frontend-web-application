import { Observable } from 'rxjs';

import { EmissionRecord, EmissionRecordInput, FacilityOption } from '../model/emission-record.model';

/**
 * Repository contract of Emissions Management.
 * An emission record is an activity data entry together with its emission source.
 */
export abstract class EmissionsRepository {

  /** Emission records of the given organization. */
  abstract getAll(organizationId: number): Observable<EmissionRecord[]>;

  /** Facilities (sites) of the organization where sources can be registered. */
  abstract getFacilities(organizationId: number): Observable<FacilityOption[]>;

  abstract create(organizationId: number, input: EmissionRecordInput): Observable<EmissionRecord>;

  abstract update(organizationId: number, record: EmissionRecord, input: EmissionRecordInput): Observable<EmissionRecord>;

  /** Deletes the activity data, and its source when no other activity data uses it. */
  abstract delete(record: EmissionRecord): Observable<void>;
}
