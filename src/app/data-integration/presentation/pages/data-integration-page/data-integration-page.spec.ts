import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';

import { DataIntegrationRepository } from '../../../domain/repository/data-integration.repository';
import { EmissionSourcesCatalog } from '../../../infrastructure/acl/emission-sources-catalog.service';
import { DataIntegrationOrganizationContext } from '../../../infrastructure/acl/organization-context.service';
import { InMemoryDataIntegrationRepository } from '../../../testing/in-memory-data-integration.repository';
import { DataIntegrationPage } from './data-integration-page';

/** Simulates choosing a file in the file input (jsdom has no DataTransfer). */
function chooseFile(input: HTMLInputElement, file: File): void {
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  input.dispatchEvent(new Event('change'));
}

describe('DataIntegrationPage', () => {
  async function render() {
    await TestBed.configureTestingModule({
      imports: [DataIntegrationPage],
      providers: [
        provideTranslateService(),
        { provide: DataIntegrationRepository, useClass: InMemoryDataIntegrationRepository },
        { provide: DataIntegrationOrganizationContext, useValue: { currentOrganizationId: () => 1 } },
        { provide: EmissionSourcesCatalog, useValue: { sourcesOf: () => of([]) } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(DataIntegrationPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('shows the upload area and the import history', async () => {
    const element = (await render()).nativeElement as HTMLElement;
    expect(element.querySelector('.dropzone')).not.toBeNull();
    expect(element.querySelector('.history')?.textContent).toContain('ERP');
  });

  it('shows the review of a file with valid rows and rows with errors (US-41)', async () => {
    const fixture = await render();
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    chooseFile(input, new File(['emissionSourceId,period,quantity,unit\n'], 'october.csv', { type: 'text/csv' }));
    fixture.detectChanges();

    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr');
    expect(rows.length).toBeGreaterThanOrEqual(3);
    expect((fixture.nativeElement as HTMLElement).querySelector('.invalid-row')?.textContent).toContain('dataIntegration.issues.period');
  });

  it('rejects files that are not CSV before sending them', async () => {
    const fixture = await render();
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    chooseFile(input, new File(['x'], 'data.xlsx'));
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.form-error')?.textContent).toContain('dataIntegration.errors.notCsv');
  });

  it('lists the API keys of the organization in the second tab', async () => {
    const fixture = await render();
    const element = fixture.nativeElement as HTMLElement;
    (element.querySelector('#tab-api-keys') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(element.querySelector('#panel-api-keys')?.textContent).toContain('eco_abcdefgh');
    expect(element.querySelector('#tab-api-keys')?.getAttribute('aria-selected')).toBe('true');
  });
});
