import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { AuthService } from '../../../../identity-access-management/application/auth.service';
import { PLANS, PlanId, normalizePlan, planPrice } from '../../../domain/model/plan';
import { RouterLink } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { TranslatePipe } from '@ngx-translate/core';

import { OrganizationStore } from '../../../application/organization.store';

@Component({
  selector: 'app-organization-overview',
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatSelectModule,
    MatFormFieldModule,
    MatCardModule,
    MatDividerModule,
    MatIconModule,
    MatListModule,
    MatProgressSpinnerModule,
    TranslatePipe
  ],
  templateUrl: './organization-overview.html',
  styleUrl: './organization-overview.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrganizationOverview {

  protected readonly store = inject(OrganizationStore);

  protected readonly auth = inject(AuthService);
  protected readonly plans = PLANS;
  protected readonly normalizePlan = normalizePlan;
  protected readonly planPrice = planPrice;
  protected readonly chosenPlan = signal<PlanId | null>(null);
  protected readonly savingPlan = signal(false);
  protected readonly planMessage = signal('');

  protected savePlan(): void {
    const next = this.chosenPlan();
    if (!next || this.savingPlan() || this.auth.account()?.role !== 'ADMIN') return;
    this.savingPlan.set(true);
    this.planMessage.set('');
    this.store.updateOrganization({ plan: next }).subscribe({
      next: () => {
        this.chosenPlan.set(null);
        this.savingPlan.set(false);
        this.planMessage.set('plans.saved');
      },
      error: () => {
        this.savingPlan.set(false);
        this.planMessage.set('plans.error');
      }
    });
  }

  constructor() {
    this.store.loadOverview();
  }
}
