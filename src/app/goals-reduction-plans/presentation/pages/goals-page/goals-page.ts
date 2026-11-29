import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatChip } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltip } from '@angular/material/tooltip';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Observable } from 'rxjs';

import { GoalsStore } from '../../../application/goals.store';
import {
  EnvironmentalInitiative,
  GOAL_STATUSES,
  GoalInput,
  GoalStatus,
  INITIATIVE_STATUSES,
  InitiativeInput,
  InitiativeStatus,
  PlanInput,
  ReductionGoal,
  ReductionPlan
} from '../../../domain/model/reduction-goal.model';
import { GoalsConfirmDialog } from '../../components/confirm-dialog/confirm-dialog';
import { GoalFormDialog } from '../../components/goal-form-dialog/goal-form-dialog';
import { InitiativeFormDialog } from '../../components/initiative-form-dialog/initiative-form-dialog';
import { PlanFormDialog } from '../../components/plan-form-dialog/plan-form-dialog';

/** Goals and Reduction Plans page: US-21 to US-25 and US-38 to US-40. */
@Component({
  selector: 'app-goals-page',
  imports: [DecimalPipe, MatButton, MatIconButton, MatChip, MatFormField, MatLabel, MatIcon, MatMenu, MatMenuItem,
    MatMenuTrigger, MatProgressBar, MatSelect, MatOption, MatTooltip, TranslatePipe],
  templateUrl: './goals-page.html',
  styleUrl: './goals-page.css'
})
export class GoalsPage implements OnInit {
  protected readonly store = inject(GoalsStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);
  protected readonly statuses = GOAL_STATUSES;
  protected readonly initiativeStatuses = INITIATIVE_STATUSES;
  protected readonly loadError = signal(false);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.reload();
  }

  protected reload(): void {
    this.loading.set(true);
    this.store.load().subscribe({
      next: () => {
        this.loadError.set(false);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      }
    });
  }

  protected openCreate(): void {
    this.dialog.open(GoalFormDialog, {
      width: '720px', maxWidth: '95vw',
      data: { save: (input: GoalInput) => this.store.create(input) }
    }).afterClosed().subscribe(goal => { if (goal) this.notify('goals.messages.created'); });
  }

  protected openEdit(goal: ReductionGoal): void {
    this.dialog.open(GoalFormDialog, {
      width: '720px', maxWidth: '95vw',
      data: { goal, save: (input: GoalInput) => this.store.update(goal.id, input) }
    }).afterClosed().subscribe(updated => { if (updated) this.notify('goals.messages.updated'); });
  }

  protected updateStatus(goal: ReductionGoal, status: GoalStatus): void {
    if (goal.status === status) return;
    this.run(this.store.updateStatus(goal.id, status), 'goals.messages.statusUpdated');
  }

  protected confirmDeleteGoal(goal: ReductionGoal): void {
    this.confirm('goals.delete.goalTitle', 'goals.delete.goalMessage', goal.name, () =>
      this.run(this.store.delete(goal.id), 'goals.messages.deleted'));
  }

  protected openCreatePlan(goal: ReductionGoal): void {
    this.dialog.open(PlanFormDialog, {
      maxWidth: '95vw',
      data: { goalName: goal.name, save: (input: PlanInput) => this.store.createPlan(goal.id, input) }
    }).afterClosed().subscribe(updated => { if (updated) this.notify('goals.messages.planCreated'); });
  }

  protected confirmDeletePlan(goal: ReductionGoal, plan: ReductionPlan): void {
    this.confirm('goals.delete.planTitle', 'goals.delete.planMessage', plan.name, () =>
      this.run(this.store.deletePlan(goal.id, plan.id), 'goals.messages.planDeleted'));
  }

  protected openCreateInitiative(goal: ReductionGoal, plan: ReductionPlan): void {
    this.dialog.open(InitiativeFormDialog, {
      maxWidth: '95vw',
      data: {
        planName: plan.name,
        save: (input: InitiativeInput) => this.store.registerInitiative(goal.id, plan.id, input)
      }
    }).afterClosed().subscribe(updated => { if (updated) this.notify('goals.messages.initiativeCreated'); });
  }

  protected updateInitiativeStatus(goal: ReductionGoal, plan: ReductionPlan, initiative: EnvironmentalInitiative,
                                   status: InitiativeStatus): void {
    if (initiative.status === status) return;
    this.run(this.store.updateInitiativeStatus(goal.id, plan.id, initiative.id, status), 'goals.messages.initiativeUpdated');
  }

  protected confirmDeleteInitiative(goal: ReductionGoal, plan: ReductionPlan, initiative: EnvironmentalInitiative): void {
    this.confirm('goals.delete.initiativeTitle', 'goals.delete.initiativeMessage', initiative.name, () =>
      this.run(this.store.deleteInitiative(goal.id, plan.id, initiative.id), 'goals.messages.initiativeDeleted'));
  }

  private confirm(title: string, message: string, name: string, onConfirm: () => void): void {
    this.dialog.open(GoalsConfirmDialog, { width: '440px', maxWidth: '95vw', data: { title, message, name } })
      .afterClosed().subscribe((confirmed?: boolean) => { if (confirmed) onConfirm(); });
  }

  private run(operation: Observable<unknown>, successKey: string): void {
    operation.subscribe({
      next: () => this.notify(successKey),
      error: () => this.notify('goals.messages.operationFailed')
    });
  }

  private notify(key: string): void {
    this.snackBar.open(this.translate.instant(key), this.translate.instant('goals.actions.close'), { duration: 5000 });
  }
}
