import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { DataIntegrationRepository } from '../domain/repository/data-integration.repository';
import { EmissionSourcesCatalog } from '../infrastructure/acl/emission-sources-catalog.service';
import { DataIntegrationOrganizationContext } from '../infrastructure/acl/organization-context.service';
import { InMemoryDataIntegrationRepository } from '../testing/in-memory-data-integration.repository';
import { DataIntegrationStore } from './data-integration.store';

describe('DataIntegrationStore', () => {
  let store: DataIntegrationStore;
  const file = new File(['x'], 'october.csv', { type: 'text/csv' });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: DataIntegrationRepository, useClass: InMemoryDataIntegrationRepository },
        { provide: DataIntegrationOrganizationContext, useValue: { currentOrganizationId: () => 1 } },
        { provide: EmissionSourcesCatalog, useValue: { sourcesOf: () => of([{ id: 'src-1', name: 'Boiler', facilityName: 'Lima', scope: 'SCOPE_1' }]) } }
      ]
    });
    store = TestBed.inject(DataIntegrationStore);
    store.loadImports().subscribe();
    store.loadApiKeys().subscribe();
  });

  it('previews a file without importing it and then imports the valid rows (US-41)', () => {
    store.previewFile(file).subscribe();
    expect(store.validRowCount()).toBe(2);
    expect(store.invalidRowCount()).toBe(1);
    expect(store.imports()).toHaveLength(1);

    store.importSelectedFile().subscribe();
    expect(store.lastImport()?.status).toBe('PARTIALLY_COMPLETED');
    expect(store.imports()[0].sourceName).toBe('october.csv');
    expect(store.preview()).toBeNull();
    expect(store.selectedFile()).toBeNull();

    store.startNewImport();
    expect(store.lastImport()).toBeNull();
  });

  it('discards the selected file', () => {
    store.previewFile(file).subscribe();
    store.discardFile();
    expect(store.preview()).toBeNull();
    expect(() => store.importSelectedFile()).toThrow();
  });

  it('builds the template with the emission sources of the organization', () => {
    let template = '';
    store.template().subscribe(content => (template = content));
    expect(template.split('\n')[1]).toBe('src-1,,,');
  });

  it('issues and revokes API keys, keeping revoked keys in the list', () => {
    expect(store.activeApiKeys()).toBe(1);
    let key = '';
    store.issueApiKey('BI tool').subscribe(issued => (key = issued.key));
    expect(key).toContain('eco_');
    expect(store.apiKeys()[0].name).toBe('BI tool');
    expect(store.activeApiKeys()).toBe(2);

    store.revokeApiKey(store.apiKeys()[0].id).subscribe();
    expect(store.apiKeys()).toHaveLength(2);
    expect(store.apiKeys()[0].active).toBe(false);
    expect(store.activeApiKeys()).toBe(1);
  });
});
