import { type FeatureFlagReleaseName } from '@app/flows/fines/types/feature-flag-release-name.type';
import { type IDashboardPageConfigurationLink } from '@hmcts/opal-frontend-common/pages/dashboard-page/interfaces';

export interface IDashboardLink extends IDashboardPageConfigurationLink {
  featureFlag?: FeatureFlagReleaseName;
}
