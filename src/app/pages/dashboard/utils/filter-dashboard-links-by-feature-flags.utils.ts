import { type IDashboardPageConfiguration } from '@hmcts/opal-frontend-common/pages/dashboard-page/interfaces';
import { type IDashboardLink } from '../interfaces/dashboard-link.interface';

/** Filters optional link-level release flags without changing the original dashboard configuration. */
export function filterDashboardLinksByFeatureFlags(
  config: IDashboardPageConfiguration,
  featureFlags: Readonly<Record<string, unknown>>,
): IDashboardPageConfiguration {
  const isLinkEnabled = ({ featureFlag }: IDashboardLink): boolean =>
    featureFlag === undefined || featureFlags[featureFlag] === true;

  return {
    ...config,
    highlights: config.highlights.filter(isLinkEnabled),
    groups: config.groups.map((group) => ({
      ...group,
      links: group.links.filter(isLinkEnabled),
    })),
  };
}
