import { provideHttpClient, withFetch, withInterceptors, withInterceptorsFromDi } from '@angular/common/http';
import { EnvironmentProviders } from '@angular/core';
import { contentDigestInterceptor } from '@hmcts/opal-frontend-common/interceptors/content-digest';
import { httpRetryInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-retry';

/** Gives the amount page its own HTTP error handling with the standard transport and XSRF configuration. */
export function provideWriteOffAmountHttp(): EnvironmentProviders {
  return provideHttpClient(
    withFetch(),
    withInterceptors([contentDigestInterceptor, httpRetryInterceptor]),
    withInterceptorsFromDi(),
  );
}
