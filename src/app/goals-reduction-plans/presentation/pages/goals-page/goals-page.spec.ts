import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { GoalsRepository } from '../../../domain/repository/goals.repository';
import { GoalsOrganizationContext } from '../../../infrastructure/acl/organization-context.service';
import { InMemoryGoalsRepository } from '../../../testing/in-memory-goals.repository';
import { GoalsPage } from './goals-page';

describe('GoalsPage', () => {
  async function render() {
    await TestBed.configureTestingModule({
      imports: [GoalsPage],
      providers: [
        provideTranslateService(),
        { provide: GoalsRepository, useClass: InMemoryGoalsRepository },
        { provide: GoalsOrganizationContext, useValue: { currentOrganizationId: () => 1 } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(GoalsPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the goals of the organization with their progress (US-22, US-40)', async () => {
    const element = await render();
    const cards = element.querySelectorAll('.goal-card');
    expect(cards).toHaveLength(2);
    expect(cards[0].textContent).toContain('Reduce total emissions');
    expect(cards[0].querySelector('mat-progress-bar')).not.toBeNull();
    expect(cards[1].textContent).toContain('goals.progress.none');
  });
});
