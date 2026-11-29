import { Observable, of, throwError } from 'rxjs';

import { ApiKey, ImportBatch, ImportPreview, IssuedApiKey } from '../domain/model/data-integration.model';
import { DataIntegrationRepository } from '../domain/repository/data-integration.repository';

/** In-memory test double of the repository contract (no API, no browser storage). Only for tests. */
export class InMemoryDataIntegrationRepository extends DataIntegrationRepository {
  private imports: (ImportBatch & { organizationId: number })[] = [{
    id: 'imp-1', organizationId: 1, channel: 'API', sourceName: 'ERP', status: 'COMPLETED', totalRows: 3,
    acceptedRows: 3, rejectedRows: 0, issues: [], importedAt: '2026-11-20T10:00:00Z'
  }];
  private keys: (ApiKey & { organizationId: number })[] = [{
    id: 'key-1', organizationId: 1, name: 'ERP', keyPrefix: 'eco_abcdefgh', active: true,
    createdAt: '2026-11-01T10:00:00Z', lastUsedAt: '2026-11-20T10:00:00Z', revokedAt: null
  }];
  private sequence = 1;

  preview(_organizationId: number, file: File): Observable<ImportPreview> {
    if (file.name === 'bad-structure.csv') return throwError(() => ({ status: 422 }));
    return of({
      fileName: file.name,
      totalRows: 3,
      validRows: [
        { rowNumber: 2, emissionSourceId: 'src-1', sourceName: 'Boiler', facilityName: 'Lima Plant', scope: 'SCOPE_1',
          period: '2026-10', quantity: 120, unit: 'm3' },
        { rowNumber: 3, emissionSourceId: 'src-2', sourceName: 'Grid', facilityName: 'Lima Plant', scope: 'SCOPE_2',
          period: '2026-10', quantity: 800, unit: 'kWh' }
      ],
      issues: [{ rowNumber: 4, message: 'period must be a valid YYYY-MM' }]
    });
  }

  importFile(organizationId: number, file: File): Observable<ImportBatch> {
    const batch = {
      id: `imp-${++this.sequence}`, organizationId, channel: 'CSV' as const, sourceName: file.name,
      status: 'PARTIALLY_COMPLETED' as const, totalRows: 3, acceptedRows: 2, rejectedRows: 1,
      issues: [{ rowNumber: 4, message: 'period must be a valid YYYY-MM' }], importedAt: '2026-11-28T12:00:00Z'
    };
    this.imports = [batch, ...this.imports];
    return of(batch);
  }

  getImports(organizationId: number): Observable<ImportBatch[]> {
    return of(this.imports.filter(batch => batch.organizationId === organizationId));
  }

  getApiKeys(organizationId: number): Observable<ApiKey[]> {
    return of(this.keys.filter(key => key.organizationId === organizationId));
  }

  issueApiKey(organizationId: number, name: string): Observable<IssuedApiKey> {
    const apiKey = {
      id: `key-${++this.sequence}`, organizationId, name, keyPrefix: 'eco_newkey00', active: true,
      createdAt: '2026-11-28T12:00:00Z', lastUsedAt: null, revokedAt: null
    };
    this.keys = [apiKey, ...this.keys];
    return of({ apiKey, key: 'eco_newkey00-secret-value' });
  }

  revokeApiKey(apiKeyId: string): Observable<void> {
    if (!this.keys.some(key => key.id === apiKeyId)) return throwError(() => ({ status: 404 }));
    this.keys = this.keys.map(key => key.id === apiKeyId ? { ...key, active: false, revokedAt: '2026-11-28T12:00:00Z' } : key);
    return of(undefined);
  }
}
