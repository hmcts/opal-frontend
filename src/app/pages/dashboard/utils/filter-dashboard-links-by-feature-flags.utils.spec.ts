import { type FeatureFlagReleaseName } from '@app/flows/fines/types/feature-flag-release-name.type';
import { type IDashboardPageConfiguration } from '@hmcts/opal-frontend-common/pages/dashboard-page/interfaces';
import { describe, expect, it } from 'vitest';
import { type IDashboardLink } from '../interfaces/dashboard-link.interface';
import { filterDashboardLinksByFeatureFlags } from './filter-dashboard-links-by-feature-flags.utils';

const createLink = (id: string, featureFlag?: FeatureFlagReleaseName): IDashboardLink => ({
  id,
  text: `Link ${id}`,
  routerLink: ['/dashboard', id],
  fragment: 'overview',
  permissionIds: [17],
  newTab: true,
  style: 'govuk-link--no-visited-state',
  featureFlag,
});

const createConfig = (): IDashboardPageConfiguration => ({
  title: 'Example dashboard',
  highlights: [createLink('featured', 'release-featured'), createLink('plain-highlight')],
  groups: [
    {
      id: 'example-group',
      title: 'Example group',
      links: [createLink('grouped', 'release-grouped'), createLink('plain-grouped')],
    },
  ],
});

describe('filterDashboardLinksByFeatureFlags', () => {
  it('preserves enabled and unflagged links with all dashboard, group and link metadata', () => {
    const config = createConfig();

    const result = filterDashboardLinksByFeatureFlags(config, {
      'release-featured': true,
      'release-grouped': true,
    });

    expect(result).toEqual(config);
  });

  it('keeps unflagged links when the required release flags are missing', () => {
    const result = filterDashboardLinksByFeatureFlags(createConfig(), {});

    expect(result.highlights.map((link) => link.id)).toEqual(['plain-highlight']);
    expect(result.groups[0].links.map((link) => link.id)).toEqual(['plain-grouped']);
    expect(result.groups[0].title).toBe('Example group');
  });

  it.each([false, 'true', 1, null])(
    'hides flagged highlights and grouped links when their flag value is %j',
    (value) => {
      const result = filterDashboardLinksByFeatureFlags(createConfig(), {
        'release-featured': value,
        'release-grouped': value,
      });

      expect(result.highlights.map((link) => link.id)).toEqual(['plain-highlight']);
      expect(result.groups[0].links.map((link) => link.id)).toEqual(['plain-grouped']);
    },
  );

  it.each([
    [true, false, ['featured', 'plain-highlight'], ['plain-grouped']],
    [false, true, ['plain-highlight'], ['grouped', 'plain-grouped']],
  ] as const)(
    'gates different links independently when featured=%s and grouped=%s',
    (featured, grouped, highlights, links) => {
      const result = filterDashboardLinksByFeatureFlags(createConfig(), {
        'release-featured': featured,
        'release-grouped': grouped,
      });

      expect(result.highlights.map((link) => link.id)).toEqual(highlights);
      expect(result.groups[0].links.map((link) => link.id)).toEqual(links);
    },
  );

  it('does not mutate the configuration and restores links when filtering again after flags are enabled', () => {
    const config = createConfig();
    const original = structuredClone(config);

    filterDashboardLinksByFeatureFlags(config, {});
    const enabled = filterDashboardLinksByFeatureFlags(config, {
      'release-featured': true,
      'release-grouped': true,
    });

    expect(config).toEqual(original);
    expect(enabled).toEqual(original);
  });
});
