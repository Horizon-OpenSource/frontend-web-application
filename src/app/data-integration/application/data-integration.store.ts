import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable, tap } from 'rxjs';

import { buildCsvTemplate } from '../domain/model/csv-template';
import { ApiKey, ImportBatch, ImportPreview, IssuedApiKey } from '../domain/model/data-integration.model';
import { DataIntegrationRepository } from '../domain/repository/data-integration.repository';
import { EmissionSourcesCatalog } from '../infrastructure/acl/emission-sources-catalog.service';
import { DataIntegrationOrganizationContext } from '../infrastructure/acl/organization-context.service';

/** Application state of Data Integration: CSV import (US-41) and API keys for external systems. */
@Injectable({ providedIn: 'root' })
export class DataIntegrationStore {
  private readonly repository = inject(DataIntegrationRepository);
  private readonly organization = inject(DataIntegrationOrganizationContext);
  private readonly sources = inject(EmissionSourcesCatalog);

  private readonly importsSignal = signal<ImportBatch[]>([]);
  private readonly apiKeysSignal = signal<ApiKey[]>([]);
  private readonly selectedFileSignal = signal<File | null>(null);
  private readonly previewSignal = signal<ImportPreview | null>(null);
  private readonly lastImportSignal = signal<ImportBatch | null>(null);

  readonly imports = this.importsSignal.asReadonly();
  readonly apiKeys = this.apiKeysSignal.asReadonly();
  readonly selectedFile = this.selectedFileSignal.asReadonly();
  readonly preview = this.previewSignal.asReadonly();
  readonly lastImport = this.lastImportSignal.asReadonly();
  readonly validRowCount = computed(() => this.previewSignal()?.validRows.length ?? 0);
  readonly invalidRowCount = computed(() => this.previewSignal()?.issues.length ?? 0);
  readonly activeApiKeys = computed(() => this.apiKeysSignal().filter(key => key.active).length);

  loadImports(): Observable<ImportBatch[]> {
    return this.repository.getImports(this.organizationId()).pipe(tap(imports => this.importsSignal.set(imports)));
  }

  loadApiKeys(): Observable<ApiKey[]> {
    return this.repository.getApiKeys(this.organizationId()).pipe(tap(keys => this.apiKeysSignal.set(keys)));
  }

  /** Validates the file in the backend and keeps it selected until it is imported or discarded. */
  previewFile(file: File): Observable<ImportPreview> {
    this.lastImportSignal.set(null);
    this.previewSignal.set(null);
    this.selectedFileSignal.set(file);
    return this.repository.preview(this.organizationId(), file).pipe(tap(preview => this.previewSignal.set(preview)));
  }

  /** Imports the valid rows of the selected file and adds the result to the history. */
  importSelectedFile(): Observable<ImportBatch> {
    const file = this.selectedFileSignal();
    if (!file) throw new Error('No file selected');
    return this.repository.importFile(this.organizationId(), file).pipe(tap(batch => {
      this.importsSignal.update(imports => [batch, ...imports]);
      this.lastImportSignal.set(batch);
      this.selectedFileSignal.set(null);
      this.previewSignal.set(null);
    }));
  }

  discardFile(): void {
    this.selectedFileSignal.set(null);
    this.previewSignal.set(null);
  }

  startNewImport(): void {
    this.discardFile();
    this.lastImportSignal.set(null);
  }

  /** CSV template with one row for each emission source of the organization. */
  template(): Observable<string> {
    return this.sources.sourcesOf(this.organizationId()).pipe(map(sources => buildCsvTemplate(sources)));
  }

  issueApiKey(name: string): Observable<IssuedApiKey> {
    return this.repository.issueApiKey(this.organizationId(), name)
      .pipe(tap(issued => this.apiKeysSignal.update(keys => [issued.apiKey, ...keys])));
  }

  /** The key stays in the list as revoked, like in the backend. */
  revokeApiKey(apiKeyId: string): Observable<void> {
    return this.repository.revokeApiKey(apiKeyId).pipe(tap(() => this.apiKeysSignal.update(keys => keys.map(key =>
      key.id === apiKeyId ? { ...key, active: false, revokedAt: key.revokedAt ?? new Date().toISOString() } : key))));
  }

  private organizationId(): number {
    return this.organization.currentOrganizationId();
  }
}
