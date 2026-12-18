import { HttpContextToken, HttpInterceptorFn } from '@angular/common/http';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';

/** Lets a request handled by its caller avoid a competing global error banner or redirect. */
export const HANDLE_HTTP_ERROR_LOCALLY = new HttpContextToken(() => false);

export const appHttpErrorInterceptor: HttpInterceptorFn = (request, next) =>
  request.context.get(HANDLE_HTTP_ERROR_LOCALLY) ? next(request) : httpErrorInterceptor(request, next);
