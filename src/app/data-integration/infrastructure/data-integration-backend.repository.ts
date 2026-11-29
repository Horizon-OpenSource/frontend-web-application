import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { BACKEND_API_BASE_URL } from '../../shared/infrastructure/api/api.config';
import { ApiKey, ImportBatch, ImportPreview, IssuedApiKey } from '../domain/model/data-integration.model';
import { DataIntegrationRepository } from '../domain/repository/data-integration.repository';

/** Preview as returned by the Spring Boot API (decimals may arrive as numbers or strings). */
export interface ImportPreviewResource extends Omit<ImportPreview, 'validRows'> {
  validCount: number;
  invalidCount: number;
  validRows: (Omit<ImportPreview['validRows'][number], 'quantity'> & { quantity: number | string })[];
}

/** Data Integration repository backed by the Spring Boot RESTful Web Services. */
@Injectable({ providedIn: 'root' })
export class DataIntegrationBackendRepository extends DataIntegrationRepository {
  private readonly http = inject(HttpClient);
  private readonly importsUrl = `${BACKEND_API_BASE_URL}/activity-imports`;
  private readonly apiKeysUrl = `${BACKEND_API_BASE_URL}/api-keys`;

  preview(organizationId: number, file: File): Observable<ImportPreview> {
    return this.http.post<ImportPreviewResource>(`${this.importsUrl}/preview`, this.form(organizationId, file))
      .pipe(map(resource => ({
        fileName: resource.fileName,
        totalRows: resource.totalRows,
        issues: resource.issues,
        validRows: resource.validRows.map(row => ({ ...row, quantity: Number(row.quantity) }))
      })));
  }

  importFile(organizationId: number, file: File): Observable<ImportBatch> {
    return this.http.post<ImportBatch>(this.importsUrl, this.form(organizationId, file));
  }

  getImports(organizationId: number): Observable<ImportBatch[]> {
    return this.http.get<ImportBatch[]>(this.importsUrl, { params: { organizationId } });
  }

  getApiKeys(organizationId: number): Observable<ApiKey[]> {
    return this.http.get<(ApiKey & { organizationId?: number })[]>(this.apiKeysUrl, { params: { organizationId } })
      .pipe(map(keys => keys.map(key => this.toApiKey(key))));
  }

  issueApiKey(organizationId: number, name: string): Observable<IssuedApiKey> {
    return this.http.post<IssuedApiKey>(this.apiKeysUrl, { organizationId, name })
      .pipe(map(issued => ({ apiKey: this.toApiKey(issued.apiKey), key: issued.key })));
  }

  revokeApiKey(apiKeyId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiKeysUrl}/${apiKeyId}`);
  }

  private form(organizationId: number, file: File): FormData {
    const form = new FormData();
    form.append('organizationId', String(organizationId));
    form.append('file', file, file.name);
    return form;
  }

  private toApiKey({ id, name, keyPrefix, active, createdAt, lastUsedAt, revokedAt }: ApiKey): ApiKey {
    return { id, name, keyPrefix, active, createdAt, lastUsedAt: lastUsedAt ?? null, revokedAt: revokedAt ?? null };
  }
}
