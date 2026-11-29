import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogTitle } from '@angular/material/dialog';
import { TranslatePipe } from '@ngx-translate/core';

/** Confirmation before revoking an API key. */
@Component({
  selector: 'app-revoke-key-dialog',
  imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose, MatButton, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ 'dataIntegration.apiKeys.revokeTitle' | translate }}</h2>
    <mat-dialog-content><p>{{ 'dataIntegration.apiKeys.revokeMessage' | translate:{ name: data.name } }}</p></mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [mat-dialog-close]="false">{{ 'dataIntegration.actions.cancel' | translate }}</button>
      <button mat-flat-button type="button" class="danger" [mat-dialog-close]="true">{{ 'dataIntegration.actions.revoke' | translate }}</button>
    </mat-dialog-actions>
  `,
  styles: [`.danger { background: #b3261e; color: #fff; }`]
})
export class RevokeKeyDialog {
  protected readonly data = inject<{ name: string }>(MAT_DIALOG_DATA);
}
