import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering } from '@angular/platform-server';
import { Routes } from '@angular/router';
import { routing as commonRouting } from '@hmcts/opal-frontend-common/pages';
import { PAGES_ROUTING_PATHS } from '@hmcts/opal-frontend-common/pages/routing/constants';
import { createAppConfig } from './app.config';

const { concurrencyFailure, permissionDenied, internalServerError } = PAGES_ROUTING_PATHS.children;
const serverRoutes: Routes = [
  ...commonRouting.filter(
    ({ path }) => path === concurrencyFailure || path === permissionDenied || path === internalServerError,
  ),
  // Leave the outlet empty until the browser can check the session.
  { path: '**', children: [] },
];

const serverConfig: ApplicationConfig = {
  providers: [provideServerRendering()],
};

export const config: ApplicationConfig = mergeApplicationConfig(createAppConfig(serverRoutes), serverConfig);
