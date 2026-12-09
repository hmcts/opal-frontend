import { init, type LDContext, type LDOptions } from '@launchdarkly/node-server-sdk';
import { Logger } from '@hmcts/nodejs-logging';
import { RELEASE_1A_1_3_FEATURE_FLAG } from '../../src/app/flows/fines/constants/release-feature-flags.constant';

const logger = Logger.getLogger('csp-feature-flag');
const context: LDContext = { kind: 'user', key: 'opal-frontend-csp', anonymous: true };

interface CspFlagClient {
  waitForInitialization(options: { timeout: number }): Promise<unknown>;
  variation(key: string, context: LDContext, defaultValue: boolean): Promise<unknown>;
  close(): void;
}

interface CspFeatureFlagConfiguration {
  enabled: boolean;
  sdkKey?: string;
  overrideValue?: boolean;
}

export interface CspFeatureFlag {
  ready: Promise<void>;
  isStrictEnabled(): Promise<boolean>;
  close(): void;
}

/** Keep a single streaming SDK client; requests evaluate its current in-memory flag data. */
export function createCspFeatureFlag(
  configuration: CspFeatureFlagConfiguration,
  initialize: (sdkKey: string, options: LDOptions) => CspFlagClient = init,
): CspFeatureFlag {
  const fixedFlag = (value: boolean): CspFeatureFlag => ({
    ready: Promise.resolve(),
    isStrictEnabled: async () => value,
    close: () => {},
  });

  if (configuration.overrideValue !== undefined) {
    return fixedFlag(configuration.overrideValue);
  }
  if (!configuration.enabled) {
    return fixedFlag(false);
  }
  if (!configuration.sdkKey) {
    logger.warn('LaunchDarkly server SDK key is not configured; using the legacy CSP.');
    return fixedFlag(false);
  }

  let client: CspFlagClient;
  try {
    client = initialize(configuration.sdkKey, {
      stream: true,
      sendEvents: false,
      diagnosticOptOut: true,
      logger: {
        debug: () => {},
        info: () => {},
        warn: () => logger.warn('LaunchDarkly CSP client reported a warning.'),
        error: () => logger.warn('LaunchDarkly CSP client reported an error.'),
      },
    });
  } catch {
    logger.warn('LaunchDarkly CSP client could not be created; using the legacy CSP.');
    return fixedFlag(false);
  }

  let closed = false;
  const ready = client.waitForInitialization({ timeout: 5 }).then(
    () => {},
    () => logger.warn('LaunchDarkly CSP initialization did not complete; using flag fallback until data is available.'),
  );

  return {
    ready,
    async isStrictEnabled() {
      await ready;
      if (closed) {
        return false;
      }
      try {
        return (await client.variation(RELEASE_1A_1_3_FEATURE_FLAG, context, false)) === true;
      } catch {
        return false;
      }
    },
    close() {
      if (!closed) {
        closed = true;
        client.close();
      }
    },
  };
}
