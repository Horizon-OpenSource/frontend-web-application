import { TestBed } from '@angular/core/testing';

import { GoalsRepository } from '../domain/repository/goals.repository';
import { GoalsOrganizationContext } from '../infrastructure/acl/organization-context.service';
import { InMemoryGoalsRepository } from '../testing/in-memory-goals.repository';
import { GoalsStore } from './goals.store';

describe('GoalsStore', () => {
  let store: GoalsStore;
  let organizationId: number;

  beforeEach(() => {
    organizationId = 1;
    TestBed.configureTestingModule({
      providers: [
        { provide: GoalsRepository, useClass: InMemoryGoalsRepository },
        { provide: GoalsOrganizationContext, useValue: { currentOrganizationId: () => organizationId } }
      ]
    });
    store = TestBed.inject(GoalsStore);
    store.load().subscribe();
  });

  it('loads only the goals of the current organization and counts them by status (US-22)', () => {
    expect(store.totalGoals()).toBe(2);
    expect(store.activeCount()).toBe(1);
    expect(store.atRiskCount()).toBe(1);
    expect(store.achievedCount()).toBe(0);

    organizationId = 2;
    store.load().subscribe();
    expect(store.totalGoals()).toBe(1);
  });

  it('filters the goals by status', () => {
    store.setStatusFilter('AT_RISK');
    expect(store.filteredGoals().map(goal => goal.name)).toEqual(['Cut scope 2 electricity']);
    store.setStatusFilter('ALL');
    expect(store.filteredGoals()).toHaveLength(2);
  });

  it('creates, edits, updates the status and deletes a goal (US-21 to US-25)', () => {
    store.create({ name: 'New goal', indicator: 'SCOPE_1', baselineValue: 500, targetValue: 300, targetDate: '2027-01-31' })
      .subscribe();
    const created = store.goals().at(-1)!;
    expect(store.totalGoals()).toBe(3);

    store.update(created.id, { name: 'Renamed', indicator: 'SCOPE_1', baselineValue: 500, targetValue: 250, targetDate: '2027-01-31' })
      .subscribe();
    expect(store.goals().at(-1)?.name).toBe('Renamed');

    store.updateStatus(created.id, 'ACHIEVED').subscribe();
    expect(store.achievedCount()).toBe(1);

    store.delete(created.id).subscribe();
    expect(store.totalGoals()).toBe(2);
  });

  it('keeps the goals unchanged when the backend rejects the data', () => {
    let failed = false;
    store.create({ name: 'Invalid', indicator: 'SCOPE_1', baselineValue: 100, targetValue: 200, targetDate: '2027-01-31' })
      .subscribe({ error: () => (failed = true) });
    expect(failed).toBe(true);
    expect(store.totalGoals()).toBe(2);
  });

  it('manages plans and initiatives of a goal (US-38 to US-40)', () => {
    const goalId = store.goals()[0].id;
    store.createPlan(goalId, { name: 'Energy plan', description: '', responsible: 'Operations' }).subscribe();
    const planId = store.goals()[0].plans[0].id;

    store.registerInitiative(goalId, planId, { name: 'LED', description: '', expectedReduction: 80 }).subscribe();
    const initiativeId = store.goals()[0].plans[0].initiatives[0].id;
    store.updateInitiativeStatus(goalId, planId, initiativeId, 'COMPLETED').subscribe();
    expect(store.goals()[0].plans[0].initiatives[0].status).toBe('COMPLETED');

    store.deleteInitiative(goalId, planId, initiativeId).subscribe();
    store.deletePlan(goalId, planId).subscribe();
    expect(store.goals()[0].plans).toHaveLength(0);
  });
});
