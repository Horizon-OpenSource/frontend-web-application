import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { DataIntegrationStore } from '../../../application/data-integration.store';
import { ApiKey } from '../../../domain/model/data-integration.model';
import { IssuedKeyDialog } from '../issued-key-dialog/issued-key-dialog';
import { RevokeKeyDialog } from '../revoke-key-dialog/revoke-key-dialog';

/** API keys that external business systems use to send or consult activity data. */
@Component({
  selector: 'app-api-keys-panel',
  imports: [DatePipe, ReactiveFormsModule, MatButton, MatFormField, MatLabel, MatError, MatInput, MatIcon, TranslatePipe],
  templateUrl: './api-keys-panel.html',
  styleUrl: './api-keys-panel.css'
})
export class ApiKeysPanel {
  protected readonly store = inject(DataIntegrationStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);
  protected readonly saving = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(80)]]
  });

  protected issue(): void {
    const name = this.form.controls.name.value.trim();
    if (this.form.invalid || !name) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.store.issueApiKey(name).subscribe({
      next: issued => {
        this.saving.set(false);
        this.form.reset();
        this.dialog.open(IssuedKeyDialog, { width: '560px', maxWidth: '95vw', disableClose: true, data: issued });
      },
      error: () => {
        this.saving.set(false);
        this.notify('dataIntegration.messages.operationFailed');
      }
    });
  }

  protected confirmRevoke(apiKey: ApiKey): void {
    this.dialog.open(RevokeKeyDialog, { width: '440px', maxWidth: '95vw', data: { name: apiKey.name } })
      .afterClosed().subscribe((confirmed?: boolean) => {
        if (!confirmed) return;
        this.store.revokeApiKey(apiKey.id).subscribe({
          next: () => this.notify('dataIntegration.messages.keyRevoked'),
          error: () => this.notify('dataIntegration.messages.operationFailed')
        });
      });
  }

  private notify(key: string): void {
    this.snackBar.open(this.translate.instant(key), this.translate.instant('dataIntegration.actions.close'), { duration: 5000 });
  }
}
