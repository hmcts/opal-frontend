import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { DashboardPage } from '@hmcts/opal-frontend-common/pages/dashboard-page';
import { map } from 'rxjs';
import { DASHBOARD_PAGE_CONFIGURATION_MAP, isDashboardPageType } from './constants/dashboard-config.constant';
import { IDashboardPageConfiguration } from '@hmcts/opal-frontend-common/pages/dashboard-page/interfaces';
import { DASHBOARD_PAGE_DEFAULT_TAB } from './constants/dashboard-config-default-tab.constant';
import { DASHBOARD_CONFIG_DEFAULT_DASHBOARD } from './constants/dashboard-config-default-dashboard.constant';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { filterDashboardLinksByFeatureFlags } from './utils/filter-dashboard-links-by-feature-flags.utils';
import {
  filterDashboardConfigByFeatureFlags,
  getFeatureFlagReleaseState,
} from '@app/flows/fines/utils/fines-section-permissions.utils';

@Component({
  selector: 'app-dashboard',
  imports: [DashboardPage],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly globalStore = inject(GlobalStore);

  /**
   * Creates a signal that tracks the 'dashboardType' route parameter. This signal updates whenever the route parameters change, allowing the component to reactively determine which dashboard configuration to use based on the current URL. The initial value is set to null, indicating that no specific dashboard type has been selected yet.
   */
  private readonly dashboardType = toSignal(
    this.activatedRoute.paramMap.pipe(map((paramMap) => paramMap.get('dashboardType'))),
    { initialValue: null },
  );

  public readonly resolvedConfig = computed<IDashboardPageConfiguration>(() => {
    const dashboardType = this.dashboardType();
    const featureFlags: Record<string, unknown> = this.globalStore.featureFlags();
    const featureFlagReleaseState = getFeatureFlagReleaseState(featureFlags);

    const config =
      dashboardType && isDashboardPageType(dashboardType)
        ? DASHBOARD_PAGE_CONFIGURATION_MAP[dashboardType]
        : (DASHBOARD_PAGE_CONFIGURATION_MAP[DASHBOARD_PAGE_DEFAULT_TAB] ?? DASHBOARD_CONFIG_DEFAULT_DASHBOARD);

    return filterDashboardLinksByFeatureFlags(
      filterDashboardConfigByFeatureFlags(config, featureFlagReleaseState),
      featureFlags,
    );
  });
}
