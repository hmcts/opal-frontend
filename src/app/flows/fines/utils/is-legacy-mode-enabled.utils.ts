import { IS_LEGACY_MODE_FEATURE_FLAG } from '../constants/environment-feature-flags.constant';

export const isLegacyModeEnabled = (featureFlags: Readonly<Record<string, unknown>>): boolean =>
  (featureFlags[IS_LEGACY_MODE_FEATURE_FLAG] ?? true) === true;
