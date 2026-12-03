import { HttpContextToken, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { tap } from 'rxjs';

export const SUPPRESS_HTTP_ERROR_PRESENTATION = new HttpContextToken(() => false);

export const httpErrorPresentationInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.context.get(SUPPRESS_HTTP_ERROR_PRESENTATION)) {
    return httpErrorInterceptor(request, next);
  }

  const appInsights = inject(AppInsightsService);
  return next(request).pipe(tap({ error: (error) => appInsights.logException(error) }));
};
