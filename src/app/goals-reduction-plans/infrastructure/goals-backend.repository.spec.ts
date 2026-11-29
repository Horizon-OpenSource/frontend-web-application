import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { BACKEND_API_BASE_URL } from '../../shared/infrastructure/api/api.config';
import { ReductionGoal } from '../domain/model/reduction-goal.model';
import { GoalsBackendRepository, ReductionGoalResource } from './goals-backend.repository';

const URL = `${BACKEND_API_BASE_URL}/reduction-goals`;

const GOAL: ReductionGoalResource = {
  id: 'goal-1',
  organizationId: 1,
  name: 'Reduce 20%',
  indicator: 'TOTAL_EMISSIONS',
  baselineValue: '1000.000000',
  targetValue: 800,
  unit: 'kgCO2e',
  targetDate: '2027-12-31',
  status: 'ACTIVE',
  progress: { period: '2026-10', currentValue: '900', percentage: '50.0' },
  plans: [{
    id: 'plan-1', name: 'Energy plan', description: null, responsible: 'Operations', completionPercentage: '50.0',
    initiatives: [{ id: 'ini-1', name: 'LED', description: null, expectedReduction: '80', status: 'COMPLETED' }]
  }]
};

describe('GoalsBackendRepository', () => {
  let repository: GoalsBackendRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    repository = TestBed.inject(GoalsBackendRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the goals of the organization and converts decimals to numbers', () => {
    let goals: ReductionGoal[] = [];
    repository.getAll(1).subscribe(result => (goals = result));
    http.expectOne(req => req.url === URL && req.params.get('organizationId') === '1').flush([GOAL]);

    expect(goals[0].baselineValue).toBe(1000);
    expect(goals[0].progress?.percentage).toBe(50);
    expect(goals[0].plans[0].completionPercentage).toBe(50);
    expect(goals[0].plans[0].initiatives[0].expectedReduction).toBe(80);
  });

  it('keeps a goal without progress as null', () => {
    let goal: ReductionGoal | undefined;
    repository.getAll(1).subscribe(result => (goal = result[0]));
    http.expectOne(req => req.url === URL).flush([{ ...GOAL, progress: null, plans: [] }]);
    expect(goal?.progress).toBeNull();
  });

  it('registers a goal with the organization of the user', () => {
    repository.create(1, { name: 'Reduce', indicator: 'SCOPE_2', baselineValue: 500, targetValue: 400, targetDate: '2027-06-30' })
      .subscribe();
    const request = http.expectOne(URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      organizationId: 1, name: 'Reduce', indicator: 'SCOPE_2', baselineValue: 500, targetValue: 400, targetDate: '2027-06-30'
    });
    request.flush(GOAL);
  });

  it('uses the nested resources of the aggregate for status, plans and initiatives', () => {
    repository.updateStatus('goal-1', 'AT_RISK').subscribe();
    const status = http.expectOne(`${URL}/goal-1/status`);
    expect(status.request.method).toBe('PATCH');
    expect(status.request.body).toEqual({ status: 'AT_RISK' });
    status.flush(GOAL);

    repository.createPlan('goal-1', { name: 'Plan', description: '', responsible: '' }).subscribe();
    expect(http.expectOne(`${URL}/goal-1/plans`).request.method).toBe('POST');
    http.match(() => true).forEach(req => req.flush(GOAL));

    repository.registerInitiative('goal-1', 'plan-1', { name: 'LED', description: '', expectedReduction: null }).subscribe();
    http.expectOne(`${URL}/goal-1/plans/plan-1/initiatives`).flush(GOAL);

    repository.updateInitiativeStatus('goal-1', 'plan-1', 'ini-1', 'IN_PROGRESS').subscribe();
    const initiative = http.expectOne(`${URL}/goal-1/plans/plan-1/initiatives/ini-1/status`);
    expect(initiative.request.method).toBe('PATCH');
    initiative.flush(GOAL);

    repository.deleteInitiative('goal-1', 'plan-1', 'ini-1').subscribe();
    expect(http.expectOne(`${URL}/goal-1/plans/plan-1/initiatives/ini-1`).request.method).toBe('DELETE');
    http.match(() => true).forEach(req => req.flush(GOAL));

    repository.delete('goal-1').subscribe();
    const remove = http.expectOne(`${URL}/goal-1`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });
});
