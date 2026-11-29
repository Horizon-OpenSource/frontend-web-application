/** Result of an import: every row registered, only part of them, or none. */
export type ImportStatus = 'COMPLETED' | 'PARTIALLY_COMPLETED' | 'REJECTED';

/** How the data entered EcoTrack: a CSV file uploaded by a user or an external system with an API key. */
export type IntegrationChannel = 'CSV' | 'API';

/** A row that could not be imported: line of the file (or position in the request) and reason. */
export interface RowIssue {
  rowNumber: number;
  message: string;
}

/** A row of the file that can be imported, with the emission source it belongs to. */
export interface PreviewRow {
  rowNumber: number;
  emissionSourceId: string;
  sourceName: string;
  facilityName: string;
  scope: string;
  period: string;
  quantity: number;
  unit: string;
}

/** Validation of a file before importing it (US-41). Nothing is registered yet. */
export interface ImportPreview {
  fileName: string;
  totalRows: number;
  validRows: PreviewRow[];
  issues: RowIssue[];
}

/** An import kept in the history, with its accepted and rejected rows. */
export interface ImportBatch {
  id: string;
  channel: IntegrationChannel;
  sourceName: string;
  status: ImportStatus;
  totalRows: number;
  acceptedRows: number;
  rejectedRows: number;
  issues: RowIssue[];
  importedAt: string;
}

/** API key of an external business system, without its secret value. */
export interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  active: boolean;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

/** A new API key with its secret value, which is shown only once. */
export interface IssuedApiKey {
  apiKey: ApiKey;
  key: string;
}

/** Emission source that can be referenced in a CSV file. */
export interface EmissionSourceOption {
  id: string;
  name: string;
  facilityName: string;
  scope: string;
}
