import { type FeatureFlagReleaseName } from '../types/feature-flag-release-name.type';

export const RELEASE_1A_FEATURE_FLAG = 'release-1a' satisfies FeatureFlagReleaseName;
export const RELEASE_1A_1_1_FEATURE_FLAG = 'release-1a-1-1' satisfies FeatureFlagReleaseName;
export const RELEASE_1A_1_2_FEATURE_FLAG = 'release-1a-1-2' satisfies FeatureFlagReleaseName;
export const RELEASE_1A_1_3_FEATURE_FLAG = 'release-1a-1-3' satisfies FeatureFlagReleaseName;
export const RELEASE_1B_FEATURE_FLAG = 'release-1b' satisfies FeatureFlagReleaseName;
export const RELEASE_1B_1_1_FEATURE_FLAG = 'release-1b-1-1' satisfies FeatureFlagReleaseName;
export const RELEASE_1C_WRITE_OFF_FEATURE_FLAG = 'release-1c-write-off' satisfies FeatureFlagReleaseName;
export const RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG =
  'release-1c-enforcement-operational-reporting' satisfies FeatureFlagReleaseName;
export const RELEASE_1C_ADMINISTRATION_FEATURE_FLAG = 'release-1c-administration' satisfies FeatureFlagReleaseName;
export const RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG =
  'release-1c-financial-movements' satisfies FeatureFlagReleaseName;
export const RELEASE_1C_PAYMENT_FEATURE_FLAG = 'release-1c-payment' satisfies FeatureFlagReleaseName;
export const RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG =
  'release-1c-banking-interfaces' satisfies FeatureFlagReleaseName;
export const RELEASE_1C_AUTO_ENFORCEMENT_CONFIG_FEATURE_FLAG =
  'release-1c-auto-enforcement-config' satisfies FeatureFlagReleaseName;

export const RELEASE_1C_SUSPENSE_FEATURE_FLAG = 'release-1c-suspense' satisfies FeatureFlagReleaseName;

export const RELEASE_FEATURE_FLAGS = [
  RELEASE_1A_FEATURE_FLAG,
  RELEASE_1A_1_1_FEATURE_FLAG,
  RELEASE_1A_1_2_FEATURE_FLAG,
  RELEASE_1A_1_3_FEATURE_FLAG,
  RELEASE_1B_FEATURE_FLAG,
  RELEASE_1B_1_1_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
  RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG,
  RELEASE_1C_ADMINISTRATION_FEATURE_FLAG,
  RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG,
  RELEASE_1C_PAYMENT_FEATURE_FLAG,
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
  RELEASE_1C_SUSPENSE_FEATURE_FLAG,
] as const;
