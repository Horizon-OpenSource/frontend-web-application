import { Routes } from '@angular/router';

import {
  authGuard,
  onboardingGuard,
  adminGuard
} from './identity-access-management/infrastructure/auth.guard';

import { OrganizationShell } from './organization-management/presentation/pages/organization-shell/organization-shell';
import { OrganizationOverview } from './organization-management/presentation/pages/organization-overview/organization-overview';
import { OrganizationEdit } from './organization-management/presentation/pages/organization-edit/organization-edit';
import { Sites } from './organization-management/presentation/pages/sites/sites';
import { BusinessUnits } from './organization-management/presentation/pages/business-units/business-units';
import { OrganizationRegister } from './organization-management/presentation/pages/organization-register/organization-register';

export const routes: Routes = [
  {
    path: 'sign-in',
    data: { mode: 'sign-in' },
    loadComponent: () =>
      import('./identity-access-management/presentation/pages/auth-page/auth-page')
        .then(m => m.AuthPage)
  },
  {
    path: 'sign-up',
    data: { mode: 'sign-up' },
    loadComponent: () =>
      import('./identity-access-management/presentation/pages/auth-page/auth-page')
        .then(m => m.AuthPage)
  },
  {
    path: 'forgot-password',
    data: { mode: 'forgot-password' },
    loadComponent: () =>
      import('./identity-access-management/presentation/pages/auth-page/auth-page')
        .then(m => m.AuthPage)
  },
  {
    path: 'reset-password',
    data: { mode: 'reset-password' },
    loadComponent: () =>
      import('./identity-access-management/presentation/pages/auth-page/auth-page')
        .then(m => m.AuthPage)
  },
  {
    path: 'accept-invitation',
    data: { mode: 'accept-invitation' },
    loadComponent: () =>
      import('./identity-access-management/presentation/pages/auth-page/auth-page')
        .then(m => m.AuthPage)
  },
  {
    path: 'users',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./identity-access-management/presentation/pages/users-page/users-page')
        .then(m => m.UsersPage)
  },
  {
    path: 'register-organization',
    canActivate: [onboardingGuard],
    component: OrganizationRegister
  },
  {
    path: 'organization',
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    component: OrganizationShell,
    children: [
      {
        path: '',
        component: OrganizationOverview
      },
      {
        path: 'edit',
        component: OrganizationEdit
      },
      {
        path: 'sites',
        component: Sites
      },
      {
        path: 'business-units',
        component: BusinessUnits
      }
    ]
  },
  {
    path: 'emissions',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./emissions-management/presentation/pages/emissions-page/emissions-page')
        .then(m => m.EmissionsPage)
  },
  {
    path: 'carbon-footprint',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./carbon-footprint-calculation/carbon-footprint.routes')
        .then(m => m.CARBON_FOOTPRINT_ROUTES)
  },

  {
    path: 'goals',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./goals-reduction-plans/presentation/pages/goals-page/goals-page')
        .then(m => m.GoalsPage)
  },
  {
    path: 'data-integration',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./data-integration/presentation/pages/data-integration-page/data-integration-page')
        .then(m => m.DataIntegrationPage)
  },

  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./analytics-reports/presentation/pages/dashboard-page/dashboard-page')
        .then(m => m.DashboardPage)
  },
  {
    path: 'reports',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./analytics-reports/presentation/pages/reports-page/reports-page')
        .then(m => m.ReportsPage)
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'sign-in'
  },
  {
    path: '**',
    redirectTo: 'sign-in'
  }
];
