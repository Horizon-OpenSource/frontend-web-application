import { Component, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogTitle, MatDialogClose } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';

import { IssuedApiKey } from '../../../domain/model/data-integration.model';

/** Shows the value of a new API key. It is the only moment the key can be seen. */
@Component({
  selector: 'app-issued-key-dialog',
  imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose, MatButton, MatIcon, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ 'dataIntegration.apiKeys.issuedTitle' | translate:{ name: data.apiKey.name } }}</h2>
    <mat-dialog-content>
      <p class="warning" role="alert">
        <mat-icon aria-hidden="true">warning</mat-icon>
        <span>{{ 'dataIntegration.apiKeys.showOnce' | translate }}</span>
      </p>
      <code class="key" data-testid="issued-key">{{ data.key }}</code>
      <p class="usage">{{ 'dataIntegration.apiKeys.usage' | translate }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="copy()">
        <mat-icon aria-hidden="true">{{ copied() ? 'check' : 'content_copy' }}</mat-icon>
        {{ (copied() ? 'dataIntegration.apiKeys.copied' : 'dataIntegration.apiKeys.copy') | translate }}
      </button>
      <button mat-flat-button type="button" mat-dialog-close>{{ 'dataIntegration.actions.done' | translate }}</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .warning { align-items: center; background: #fff8e1; border-radius: 8px; color: #6d4c00; display: flex; gap: 8px; padding: 10px 12px; }
    .key { background: #f3f6f7; border: 1px solid #d8e0e3; border-radius: 8px; display: block; font-size: 14px; overflow-wrap: anywhere; padding: 12px; }
    .usage { color: #607d8b; font-size: 13px; }
  `]
})
export class IssuedKeyDialog {
  protected readonly data = inject<IssuedApiKey>(MAT_DIALOG_DATA);
  protected readonly copied = signal(false);

  protected copy(): void {
    navigator.clipboard?.writeText(this.data.key).then(() => this.copied.set(true), () => this.copied.set(false));
  }
}
