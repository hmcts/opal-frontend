import type { Express } from 'express';
import config from 'config';
import { Helmet } from '@hmcts/opal-frontend-common-node/helmet';
import { CSRFToken } from '@hmcts/opal-frontend-common-node/csrf-token';
import SessionStorage from '@hmcts/opal-frontend-common-node/session/session-storage';
import OpalApiProxy from '@hmcts/opal-frontend-common-node/proxy/opal-api-proxy';
import { AppInsights } from '@hmcts/opal-frontend-common-node/app-insights';
import { LaunchDarkly } from '@hmcts/opal-frontend-common-node/launch-darkly';
import {
  ExpiryConfiguration,
  ProxyConfiguration,
  RoutesConfiguration,
  SessionStorageConfiguration,
  OpalUserServiceConfiguration,
  UserStateConfiguration,
} from '@hmcts/opal-frontend-common-node/interfaces';
import { DEFAULT_PROXY_CONFIG } from '@hmcts/opal-frontend-common-node/constants';
import { type ITransferStateServerState } from '@hmcts/opal-frontend-common/services/transfer-state-service/interfaces';

const env = process.env['NODE_ENV'] || 'development';
const developmentMode = env === 'development';

export function getRoutesConfig(): {
  sessionExpiryConfiguration: ExpiryConfiguration;
  routesConfiguration: RoutesConfiguration;
  opalUserServiceConfiguration: OpalUserServiceConfiguration;
  userStateConfiguration: UserStateConfiguration;
  proxyConfiguration: ProxyConfiguration;
  silentRenewalLeadTimeInMilliseconds: number;
  silentRenewalFallbackLeadTimeInMilliseconds: number;
} {
  const testMode = config.get<boolean>('expiry.testMode');
  const expiryConfigPath = testMode ? 'expiry.test' : 'expiry.default';

  const sessionExpiryConfiguration: ExpiryConfiguration = {
    testMode,
    expiryTimeInMilliseconds: config.get<number>(`${expiryConfigPath}.expiryTimeInMilliseconds`),
    warningThresholdInMilliseconds: config.get<number>(`${expiryConfigPath}.warningThresholdInMilliseconds`),
    maxSessionLifetimeInMilliseconds: config.get<number>('expiry.maxSessionLifetimeInMilliseconds'),
  };

  const proxyConfiguration: ProxyConfiguration = {
    ...DEFAULT_PROXY_CONFIG,
    opalFinesServiceUrl: config.get('opal-api.opal-fines-service'),
    opalUserServiceUrl: config.get('opal-api.opal-user-service'),
    opalFileHandlingServiceUrl: config.get('opal-api.opal-file-handling-service'),
    timeoutInMilliseconds: config.get('opal-api.timeoutInMilliseconds'),
  };

  const routesConfiguration: RoutesConfiguration = {
    frontendHostname:
      env === 'development' ? config.get('frontend-hostname.dev') : config.get('frontend-hostname.prod'),
    prefix: config.get('session.prefix'),
    clientId: config.get('secrets.opal.AzureADClientId'),
    clientSecret: config.get('secrets.opal.AzureADClientSecret'),
    tenantId: config.get('secrets.opal.AzureADTenantId'),
    microsoftUrl: config.get('microsoft.url'),
    internalServerErrorPath: config.get('error-pages.internal-server-path'),
  };

  const opalUserServiceConfiguration: OpalUserServiceConfiguration = {
    userStateUrl: config.get('opal-user-service-urls.userStateUrl'),
    addUserUrl: config.get('opal-user-service-urls.addUserUrl'),
    updateUserUrl: config.get('opal-user-service-urls.updateUserUrl'),
    timeoutInMilliseconds: config.get('opal-user-service.timeoutInMilliseconds'),
    retryAttempts: config.get('opal-user-service.retryAttempts'),
    retryDelayInMilliseconds: config.get('opal-user-service.retryDelayInMilliseconds'),
  };

  const userStateConfiguration: UserStateConfiguration = {
    cacheKeyPrefix: config.get('user-state.cacheKeyPrefix'),
    routePath: config.get('user-state.routePath'),
    tokenClaim: config.get('user-state.tokenClaim'),
  };

  return {
    sessionExpiryConfiguration,
    routesConfiguration,
    opalUserServiceConfiguration,
    userStateConfiguration,
    proxyConfiguration,
    silentRenewalLeadTimeInMilliseconds: config.get<number>('expiry.silentRenewalLeadTimeInMilliseconds'),
    silentRenewalFallbackLeadTimeInMilliseconds: config.get<number>(
      'expiry.silentRenewalFallbackLeadTimeInMilliseconds',
    ),
  };
}

export function configureApiProxyRoutes(
  app: Express,
  proxyConfiguration: ProxyConfiguration,
  maxSessionLifetimeInMilliseconds?: number,
): void {
  const ipLoggingEnabled = config.get('features.ip-logging.enabled') as boolean;
  const opalUserServiceProxyTimeoutInMilliseconds = config.get<number>('opal-user-service.timeoutInMilliseconds');
  const opalFinesServiceProxyTimeoutInMilliseconds = config.get<number>('opal-fines-service.timeoutInMilliseconds');

  if (proxyConfiguration.timeoutInMilliseconds === null) {
    throw new Error('Missing opal-api.timeoutInMilliseconds configuration.');
  }

  if (proxyConfiguration.opalFinesServiceUrl) {
    app.use(
      '/opal-fines-service',
      OpalApiProxy(
        proxyConfiguration.opalFinesServiceUrl,
        ipLoggingEnabled,
        opalFinesServiceProxyTimeoutInMilliseconds,
        maxSessionLifetimeInMilliseconds,
      ),
    );
  }

  if (proxyConfiguration.opalFileHandlingServiceUrl) {
    app.use(
      '/opal-file-handling-service',
      OpalApiProxy(
        proxyConfiguration.opalFileHandlingServiceUrl,
        ipLoggingEnabled,
        proxyConfiguration.timeoutInMilliseconds,
        maxSessionLifetimeInMilliseconds,
      ),
    );
  }

  if (proxyConfiguration.opalUserServiceUrl) {
    app.use(
      '/opal-user-service',
      OpalApiProxy(
        proxyConfiguration.opalUserServiceUrl,
        ipLoggingEnabled,
        opalUserServiceProxyTimeoutInMilliseconds,
        maxSessionLifetimeInMilliseconds,
      ),
    );
  }
}

export function configureSession(server: Express): void {
  const sessionStorageConfig: SessionStorageConfiguration = {
    secret: config.get('secrets.opal.opal-frontend-cookie-secret'),
    prefix: config.get('session.prefix'),
    maxAge: config.get('session.maxAge'),
    sameSite: config.get('session.sameSite'),
    secure: config.get('session.secure'),
    domain: config.get('session.domain'),
    redisEnabled: config.get('features.redis.enabled'),
    redisConnectionString: config.get('secrets.opal.managed-redis-connection-string'),
  };

  new SessionStorage().enableFor(server, sessionStorageConfig);
}

export function configureCsrf(server: Express): void {
  new CSRFToken().enableFor(
    server,
    config.get('secrets.opal.opal-frontend-csrf-secret'),
    config.get('csrf.cookieName'),
    config.get('csrf.sameSite'),
    config.get('csrf.secure'),
  );
}

export function configureSecurityHeaders(server: Express): void {
  new Helmet(developmentMode).enableFor(server, config.get('features.helmet.enabled'));
}

export function configureMonitoring(): ITransferStateServerState {
  const launchDarkly = new LaunchDarkly().enableFor(
    config.get('features.launch-darkly.enabled'),
    config.get('features.launch-darkly.stream'),
    config.has('secrets.opal.launch-darkly-client-id') ? config.get('secrets.opal.launch-darkly-client-id') : null,
  );
  const appInsights = new AppInsights().enable(
    config.get('features.app-insights.enabled'),
    config.has('secrets.opal.app-insights-connection-string')
      ? config.get('secrets.opal.app-insights-connection-string')
      : null,
    config.has('application-insights.cloudRoleName') ? config.get('application-insights.cloudRoleName') : null,
  );

  return {
    launchDarklyConfig: launchDarkly,
    ssoEnabled: config.get('features.sso.enabled'),
    appInsightsConfig: {
      ...appInsights,
      connectionString: appInsights.connectionString ?? '',
      cloudRoleName: appInsights.cloudRoleName ?? '',
    },
    userStateCacheExpirationMilliseconds: config.get('expiry.userStateExpiryInMilliseconds'),
    userStateDomain: config.get('user-state.domain'),
    featureFlagConfig: {
      override: config.get<boolean>('features.feature-flags.override'),
      releases: config.get<Record<string, boolean>>('features.feature-flags.releases'),
    },
  };
}
