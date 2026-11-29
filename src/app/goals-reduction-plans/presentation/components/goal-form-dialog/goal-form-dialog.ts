import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable } from 'rxjs';

import { GOAL_INDICATORS, GoalIndicator, GoalInput, ReductionGoal } from '../../../domain/model/reduction-goal.model';

export interface GoalFormDialogData {
  goal?: ReductionGoal;
  save: (input: GoalInput) => Observable<ReductionGoal>;
}

/** The target must be lower than the baseline (US-21). */
function targetBelowBaseline(group: AbstractControl): ValidationErrors | null {
  const baseline = Number(group.get('baselineValue')?.value);
  const target = Number(group.get('targetValue')?.value);
  return baseline > 0 && target >= baseline ? { targetNotBelowBaseline: true } : null;
}

/** The target date must be in the future. */
function futureDate(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  const today = new Date().toISOString().slice(0, 10);
  return control.value > today ? null : { notFuture: true };
}

/** Form to register (US-21) or edit (US-23) a reduction goal. */
@Component({
  selector: 'app-goal-form-dialog',
  imports: [ReactiveFormsModule, MatDialogTitle, MatDialogContent, MatDialogActions, MatFormField, MatLabel, MatError,
    MatHint, MatSuffix, MatInput, MatSelect, MatOption, MatButton, TranslatePipe],
  templateUrl: './goal-form-dialog.html',
  styleUrl: './goal-form-dialog.css'
})
export class GoalFormDialog {
  private readonly formBuilder = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<GoalFormDialog, ReductionGoal>);
  protected readonly data = inject<GoalFormDialogData>(MAT_DIALOG_DATA);
  protected readonly indicators = GOAL_INDICATORS;
  protected readonly isEditing = Boolean(this.data.goal);
  protected readonly saving = signal(false);
  protected readonly saveError = signal(false);

  protected readonly form = this.formBuilder.nonNullable.group({
    name: [this.data.goal?.name ?? '', [Validators.required, Validators.maxLength(120)]],
    indicator: [this.data.goal?.indicator ?? ('TOTAL_EMISSIONS' as GoalIndicator), Validators.required],
    baselineValue: [this.data.goal?.baselineValue ?? (null as number | null), [Validators.required, Validators.min(0.000001)]],
    targetValue: [this.data.goal?.targetValue ?? (null as number | null), [Validators.required, Validators.min(0)]],
    targetDate: [this.data.goal?.targetDate ?? '', [Validators.required, futureDate]]
  }, { validators: targetBelowBaseline });

  protected submit(): void {
    if (this.saving()) return;
    this.saveError.set(false);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const input: GoalInput = {
      name: value.name.trim(),
      indicator: value.indicator,
      baselineValue: Number(value.baselineValue),
      targetValue: Number(value.targetValue),
      targetDate: value.targetDate
    };
    this.saving.set(true);
    this.data.save(input).subscribe({
      next: goal => this.dialogRef.close(goal),
      error: () => {
        this.saving.set(false);
        this.saveError.set(true);
      }
    });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }
}
