import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable } from 'rxjs';

import { PlanInput, ReductionGoal } from '../../../domain/model/reduction-goal.model';

export interface PlanFormDialogData {
  goalName: string;
  save: (input: PlanInput) => Observable<ReductionGoal>;
}

/** Form to create a reduction plan for a goal (US-38). */
@Component({
  selector: 'app-plan-form-dialog',
  imports: [ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatFormField, MatLabel, MatError,
    MatInput, MatButton, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ 'goals.plans.createTitle' | translate }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <mat-dialog-content class="form-column">
        <p class="context">{{ 'goals.plans.forGoal' | translate:{ name: data.goalName } }}</p>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'goals.fields.name' | translate }}</mat-label>
          <input matInput formControlName="name" maxlength="120" />
          @if (form.controls.name.invalid && form.controls.name.touched) {
            <mat-error>{{ 'goals.validation.required' | translate }}</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'goals.fields.description' | translate }}</mat-label>
          <textarea matInput rows="3" formControlName="description" maxlength="500"></textarea>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'goals.fields.responsible' | translate }}</mat-label>
          <input matInput formControlName="responsible" maxlength="120" />
        </mat-form-field>
        @if (saveError()) {
          <p class="form-error" role="alert">{{ 'goals.messages.operationFailed' | translate }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close()">{{ 'goals.actions.cancel' | translate }}</button>
        <button mat-flat-button type="submit" [disabled]="saving()">{{ 'goals.actions.save' | translate }}</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [`
    .form-column { display: flex; flex-direction: column; min-width: min(480px, 80vw); padding-top: 8px; }
    .context { color: #607d8b; margin-top: 0; }
    .form-error { color: #b3261e; font-weight: 500; }
  `]
})
export class PlanFormDialog {
  private readonly formBuilder = inject(FormBuilder);
  protected readonly dialogRef = inject(MatDialogRef<PlanFormDialog, ReductionGoal>);
  protected readonly data = inject<PlanFormDialogData>(MAT_DIALOG_DATA);
  protected readonly saving = signal(false);
  protected readonly saveError = signal(false);

  protected readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', Validators.maxLength(500)],
    responsible: ['', Validators.maxLength(120)]
  });

  protected submit(): void {
    if (this.saving()) return;
    if (this.form.invalid || !this.form.controls.name.value.trim()) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.saveError.set(false);
    this.data.save({ name: value.name.trim(), description: value.description.trim(), responsible: value.responsible.trim() })
      .subscribe({
        next: goal => this.dialogRef.close(goal),
        error: () => {
          this.saving.set(false);
          this.saveError.set(true);
        }
      });
  }
}
