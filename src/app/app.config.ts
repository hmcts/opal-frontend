import {
  provideHttpClient,
  withFetch,
  withInterceptors,
  withInterceptorsFromDi,
  withXsrfConfiguration,
} from '@angular/common/http';
import { ApplicationConfig } from '@angular/core';
import { provideClientHydration, withNoHttpTransferCache } from '@angular/platform-browser';
import { provideRouter, Routes, withInMemoryScrolling, withRouterConfig } from '@angular/router';
import { routes } from './app.routes';
import { provideOpalAppInitializer } from '@hmcts/opal-frontend-common/services/app-initializer-service';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';
import { contentDigestInterceptor } from '@hmcts/opal-frontend-common/interceptors/content-digest';
import { httpRetryInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-retry';
import { sessionContextInterceptor } from '@hmcts/opal-frontend-common/services/session-service';

export function createAppConfig(appRoutes: Routes): ApplicationConfig {
  return {
    providers: [
      provideRouter(
        appRoutes,
        withRouterConfig({
          canceledNavigationResolution: 'computed',
        }),
        withInMemoryScrolling({
          anchorScrolling: 'enabled',
          scrollPositionRestoration: 'top',
        }),
      ),
      provideClientHydration(withNoHttpTransferCache()),
      provideHttpClient(
        withFetch(),
        // Response errors unwind in reverse order, so retry handles transient failures before the error UI.
        withInterceptors([
          httpErrorInterceptor,
          sessionContextInterceptor,
          contentDigestInterceptor,
          httpRetryInterceptor,
        ]),
        withInterceptorsFromDi(),
        withXsrfConfiguration({
          headerName: 'X-XSRF-TOKEN',
          cookieName: 'XSRF-TOKEN',
        }),
      ),
      provideOpalAppInitializer(),
    ],
  };
}

export const appConfig: ApplicationConfig = createAppConfig(routes);
