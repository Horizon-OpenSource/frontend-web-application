import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { TranslatePipe } from '@ngx-translate/core';

export interface ConfirmDialogData {
  /** Translation key of the title. */
  title: string;
  /** Translation key of the message; it receives the name as parameter. */
  message: string;
  name: string;
}

/** Confirmation before deleting a goal, a plan or an initiative (US-25). */
@Component({
  selector: 'app-goals-confirm-dialog',
  imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ data.title | translate }}</h2>
    <mat-dialog-content>
      <p>{{ data.message | translate:{ name: data.name } }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="close(false)">{{ 'goals.actions.cancel' | translate }}</button>
      <button mat-flat-button type="button" class="delete-button" (click)="close(true)">{{ 'goals.actions.delete' | translate }}</button>
    </mat-dialog-actions>
  `,
  styles: [`.delete-button { background: #b3261e; color: #fff; }`]
})
export class GoalsConfirmDialog {
  private readonly dialogRef = inject(MatDialogRef<GoalsConfirmDialog, boolean>);
  protected readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);

  protected close(confirmed: boolean): void {
    this.dialogRef.close(confirmed);
  }
}
