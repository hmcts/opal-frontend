import { type FeatureFlagReleaseName } from '../types/feature-flag-release-name.type';
import { IS_LEGACY_MODE_FEATURE_FLAG } from './environment-feature-flags.constant';
import {
  RELEASE_1A_1_3_FEATURE_FLAG,
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
} from './release-feature-flags.constant';

export const FEATURE_FLAG_DASHBOARD_LINKS: Partial<
  Record<FeatureFlagReleaseName | typeof IS_LEGACY_MODE_FEATURE_FLAG, readonly string[]>
> = {
  [RELEASE_1A_1_3_FEATURE_FLAG]: ['roleMappingUploadLink'],
  [IS_LEGACY_MODE_FEATURE_FLAG]: ['roleMappingUploadLink'],
  [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: ['finesFpuLink'],
};
