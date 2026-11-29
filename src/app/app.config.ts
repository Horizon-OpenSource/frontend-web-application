import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withXhr, withInterceptors } from '@angular/common/http';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { routes } from './app.routes';
import { authInterceptor } from './identity-access-management/infrastructure/auth.interceptor';
import { AnalyticsRepository } from './analytics-reports/domain/repository/analytics.repository';
import { AnalyticsBackendRepository } from './analytics-reports/infrastructure/analytics-backend.repository';
import { OrganizationRepository } from './organization-management/domain/repository/organization.repository';
import { OrganizationBackendRepository } from './organization-management/infrastructure/organization-backend.repository';
import { EmissionsRepository } from './emissions-management/domain/repository/emissions.repository';
import { EmissionsBackendRepository } from './emissions-management/infrastructure/emissions-backend.repository';
import { DataIntegrationRepository } from './data-integration/domain/repository/data-integration.repository';
import { DataIntegrationBackendRepository } from './data-integration/infrastructure/data-integration-backend.repository';
import { GoalsRepository } from './goals-reduction-plans/domain/repository/goals.repository';
import { GoalsBackendRepository } from './goals-reduction-plans/infrastructure/goals-backend.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: AnalyticsRepository, useClass: AnalyticsBackendRepository },
    {
      provide: OrganizationRepository,
      useClass: OrganizationBackendRepository
    },
    { provide: EmissionsRepository, useClass: EmissionsBackendRepository },
    { provide: GoalsRepository, useClass: GoalsBackendRepository },
    { provide: DataIntegrationRepository, useClass: DataIntegrationBackendRepository },
    provideRouter(routes),
    provideHttpClient(withXhr(), withInterceptors([authInterceptor])),
    provideTranslateService({
      loader: provideTranslateHttpLoader({
        prefix: './i18n/',
        suffix: '.json'
      }),
      fallbackLang: 'en'
    })
  ]
};
