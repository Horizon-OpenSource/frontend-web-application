import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { DataIntegrationStore } from '../../../application/data-integration.store';
import { CSV_COLUMNS, csvFileProblem } from '../../../domain/model/csv-template';
import { PreviewRow, RowIssue } from '../../../domain/model/data-integration.model';
import { describeIssue, IssueReason } from '../../../domain/model/row-issue-messages';

/** One line of the review table: a valid row or a rejected row with its reasons. */
interface ReviewLine {
  rowNumber: number;
  row?: PreviewRow;
  reasons?: IssueReason[];
}

/** CSV import of activity data with preview, result and history (US-41). */
@Component({
  selector: 'app-csv-import-panel',
  imports: [DatePipe, DecimalPipe, MatButton, MatIcon, MatProgressBar, TranslatePipe],
  templateUrl: './csv-import-panel.html',
  styleUrl: './csv-import-panel.css'
})
export class CsvImportPanel {
  protected readonly store = inject(DataIntegrationStore);
  private readonly snackBar = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);
  protected readonly columns = CSV_COLUMNS;
  protected readonly busy = signal(false);
  protected readonly dragging = signal(false);
  /** Translation key of the problem with the selected file, if any. */
  protected readonly fileError = signal<string | null>(null);

  protected readonly reviewLines = computed<ReviewLine[]>(() => {
    const preview = this.store.preview();
    if (!preview) return [];
    const valid: ReviewLine[] = preview.validRows.map(row => ({ rowNumber: row.rowNumber, row }));
    const invalid: ReviewLine[] = preview.issues.map((issue: RowIssue) =>
      ({ rowNumber: issue.rowNumber, reasons: describeIssue(issue.message) }));
    return [...valid, ...invalid].sort((a, b) => a.rowNumber - b.rowNumber);
  });

  protected readonly lastImportReasons = computed(() =>
    (this.store.lastImport()?.issues ?? []).map(issue => ({ rowNumber: issue.rowNumber, reasons: describeIssue(issue.message) })));

  protected onFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) this.select(file);
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) this.select(file);
  }

  protected select(file: File): void {
    const problem = csvFileProblem(file);
    if (problem) {
      this.fileError.set(`dataIntegration.errors.${problem}`);
      return;
    }
    this.fileError.set(null);
    this.busy.set(true);
    this.store.previewFile(file).subscribe({
      next: () => this.busy.set(false),
      error: (error: HttpErrorResponse) => {
        this.busy.set(false);
        this.store.discardFile();
        this.fileError.set(error?.status === 422 ? 'dataIntegration.errors.structure' : 'dataIntegration.errors.previewFailed');
      }
    });
  }

  protected importRows(): void {
    if (this.busy() || this.store.validRowCount() === 0) return;
    this.busy.set(true);
    this.store.importSelectedFile().subscribe({
      next: () => this.busy.set(false),
      error: () => {
        this.busy.set(false);
        this.notify('dataIntegration.messages.importFailed');
      }
    });
  }

  protected cancel(): void {
    this.fileError.set(null);
    this.store.discardFile();
  }

  protected startNewImport(): void {
    this.fileError.set(null);
    this.store.startNewImport();
  }

  protected downloadTemplate(): void {
    this.store.template().subscribe({
      next: content => {
        const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'ecotrack-activity-data-template.csv';
        link.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.notify('dataIntegration.messages.templateFailed')
    });
  }

  private notify(key: string): void {
    this.snackBar.open(this.translate.instant(key), this.translate.instant('dataIntegration.actions.close'), { duration: 5000 });
  }
}
