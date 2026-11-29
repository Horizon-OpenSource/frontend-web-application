import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';

import { DataIntegrationStore } from '../../../application/data-integration.store';
import { ApiKeysPanel } from '../../components/api-keys-panel/api-keys-panel';
import { CsvImportPanel } from '../../components/csv-import-panel/csv-import-panel';

/** Data Integration page: CSV import (US-41) and API keys for external business systems. */
@Component({
  selector: 'app-data-integration-page',
  imports: [MatButton, CsvImportPanel, ApiKeysPanel, TranslatePipe],
  templateUrl: './data-integration-page.html',
  styleUrl: './data-integration-page.css'
})
export class DataIntegrationPage implements OnInit {
  private readonly store = inject(DataIntegrationStore);
  protected readonly loadError = signal(false);
  protected readonly activeTab = signal<'csv' | 'apiKeys'>('csv');

  ngOnInit(): void {
    this.reload();
  }

  protected reload(): void {
    forkJoin([this.store.loadImports(), this.store.loadApiKeys()]).subscribe({
      next: () => this.loadError.set(false),
      error: () => this.loadError.set(true)
    });
  }
}
