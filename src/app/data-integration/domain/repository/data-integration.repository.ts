import { Observable } from 'rxjs';

import { ApiKey, ImportBatch, ImportPreview, IssuedApiKey } from '../model/data-integration.model';

/** Repository contract of Data Integration. */
export abstract class DataIntegrationRepository {

  /** Validates a CSV file without importing it. */
  abstract preview(organizationId: number, file: File): Observable<ImportPreview>;

  /** Imports the valid rows of a CSV file. */
  abstract importFile(organizationId: number, file: File): Observable<ImportBatch>;

  /** Import history of the organization, the most recent first. */
  abstract getImports(organizationId: number): Observable<ImportBatch[]>;

  abstract getApiKeys(organizationId: number): Observable<ApiKey[]>;

  abstract issueApiKey(organizationId: number, name: string): Observable<IssuedApiKey>;

  abstract revokeApiKey(apiKeyId: string): Observable<void>;
}
