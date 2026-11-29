import { Routes } from '@angular/router';
import { FootprintStore } from './application/footprint.store';
import { FootprintRepository } from './domain/repository/footprint.repository';
import { FootprintBackendRepository } from './infrastructure/footprint-backend.repository';

/**
 * Routes of the Carbon Footprint Calculation bounded context.
 * `FootprintRepository` is implemented by `FootprintBackendRepository` (Spring Boot API).
 */
export const CARBON_FOOTPRINT_ROUTES: Routes = [
  {
    path: '',
    providers: [
      FootprintStore,
      {
        provide: FootprintRepository,
        useClass: FootprintBackendRepository
      },
    ],
    loadComponent: () =>
      import('./presentation/pages/footprint-page/footprint-page').then(
        (component) => component.FootprintPage,
      ),
  },
];
