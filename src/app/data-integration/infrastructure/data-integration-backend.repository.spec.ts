import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { BACKEND_API_BASE_URL } from '../../shared/infrastructure/api/api.config';
import { ImportPreview } from '../domain/model/data-integration.model';
import { EmissionSourcesCatalog } from './acl/emission-sources-catalog.service';
import { DataIntegrationBackendRepository } from './data-integration-backend.repository';

describe('DataIntegrationBackendRepository', () => {
  let repository: DataIntegrationBackendRepository;
  let http: HttpTestingController;
  const file = new File(['emissionSourceId,period,quantity,unit\n'], 'october.csv', { type: 'text/csv' });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    repository = TestBed.inject(DataIntegrationBackendRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends the file as multipart with the organization and converts decimals', () => {
    let preview: ImportPreview | undefined;
    repository.preview(1, file).subscribe(result => (preview = result));
    const request = http.expectOne(`${BACKEND_API_BASE_URL}/activity-imports/preview`);
    expect(request.request.method).toBe('POST');
    const body = request.request.body as FormData;
    expect(body.get('organizationId')).toBe('1');
    expect((body.get('file') as File).name).toBe('october.csv');
    request.flush({
      fileName: 'october.csv', totalRows: 2, validCount: 1, invalidCount: 1,
      validRows: [{ rowNumber: 2, emissionSourceId: 's', sourceName: 'Boiler', facilityName: 'Lima', scope: 'SCOPE_1',
        period: '2026-10', quantity: '120.500000', unit: 'm3' }],
      issues: [{ rowNumber: 3, message: 'unit is required' }]
    });
    expect(preview?.validRows[0].quantity).toBe(120.5);
    expect(preview?.issues).toHaveLength(1);
  });

  it('imports the file and reads the history', () => {
    repository.importFile(1, file).subscribe();
    const imported = http.expectOne(`${BACKEND_API_BASE_URL}/activity-imports`);
    expect(imported.request.method).toBe('POST');
    imported.flush({});

    repository.getImports(1).subscribe();
    const history = http.expectOne(req => req.url === `${BACKEND_API_BASE_URL}/activity-imports` && req.method === 'GET');
    expect(history.request.params.get('organizationId')).toBe('1');
    history.flush([]);
  });

  it('issues, lists and revokes API keys', () => {
    repository.issueApiKey(1, 'ERP').subscribe(issued => expect(issued.key).toBe('eco_secret'));
    const issue = http.expectOne(`${BACKEND_API_BASE_URL}/api-keys`);
    expect(issue.request.body).toEqual({ organizationId: 1, name: 'ERP' });
    issue.flush({ apiKey: { id: 'k1', organizationId: 1, name: 'ERP', keyPrefix: 'eco_abcdefgh', active: true,
      createdAt: '2026-11-28T12:00:00Z' }, key: 'eco_secret' });

    repository.getApiKeys(1).subscribe(keys => expect(keys[0].lastUsedAt).toBeNull());
    http.expectOne(req => req.url === `${BACKEND_API_BASE_URL}/api-keys` && req.method === 'GET')
      .flush([{ id: 'k1', name: 'ERP', keyPrefix: 'eco_abcdefgh', active: true, createdAt: '2026-11-28T12:00:00Z' }]);

    repository.revokeApiKey('k1').subscribe();
    expect(http.expectOne(`${BACKEND_API_BASE_URL}/api-keys/k1`).request.method).toBe('DELETE');
  });

  it('reads the emission sources of the organization from Emissions Management', () => {
    const catalog = TestBed.inject(EmissionSourcesCatalog);
    catalog.sourcesOf(1).subscribe(sources =>
      expect(sources).toEqual([{ id: 's1', name: 'Boiler', facilityName: 'Lima', scope: 'SCOPE_1' }]));
    const request = http.expectOne(req => req.url === `${BACKEND_API_BASE_URL}/emission-sources`);
    expect(request.request.params.get('organizationId')).toBe('1');
    request.flush([{ id: 's1', organizationId: 1, facilityId: '3', facilityName: 'Lima', name: 'Boiler', type: 'Combustion',
      scope: 'SCOPE_1', createdAt: '2026-11-01T00:00:00Z' }]);
  });
});
