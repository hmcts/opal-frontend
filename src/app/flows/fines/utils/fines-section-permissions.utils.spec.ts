import { describe, expect, it } from 'vitest';
import { FINES_PERMISSIONS } from '@app/constants/fines-permissions.constant';
import { type INavigationBarConfiguration } from '@app/interfaces/navigation-bar-configuration.interface';
import { DASHBOARD_PAGE_CONFIGURATION_MAP } from '@app/pages/dashboard/constants/dashboard-config.constant';
import { DASHBOARD_PAGE_DEFAULT_TAB } from '@app/pages/dashboard/constants/dashboard-config-default-tab.constant';
import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { ACCOUNTS_PERMISSIONS } from '../constants/accounts-permissions.constant';
import { REPORTS_PERMISSIONS } from '../constants/reports-permissions.constant';
import { SEARCH_PERMISSIONS } from '../constants/search-permissions.constant';
import {
  RELEASE_1A_1_1_FEATURE_FLAG,
  RELEASE_1A_1_2_FEATURE_FLAG,
  RELEASE_1A_1_3_FEATURE_FLAG,
  RELEASE_1A_FEATURE_FLAG,
  RELEASE_1C_ADMINISTRATION_FEATURE_FLAG,
  RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG,
  RELEASE_1B_FEATURE_FLAG,
  RELEASE_1B_1_1_FEATURE_FLAG,
  RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG,
  RELEASE_1C_PAYMENT_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
  RELEASE_1C_SUSPENSE_FEATURE_FLAG,
} from '../constants/release-feature-flags.constant';
import { FEATURE_FLAG_SECTION_PERMISSION_EXCLUSIONS } from '../constants/feature-flag-section-permission-exclusions.constant';
import {
  canAccessFinesPrimaryNavigationSection,
  filterDashboardConfigByFeatureFlags,
  getAccessiblePrimaryNavigationItems,
  getDashboardLandingType,
  getFeatureFlagReleaseState,
  getFirstAccessibleDashboardType,
  getRequiredPermissionIdsForSection,
  getUserPermissionIds,
  hasAnyPermission,
  isFinesPrimaryNavigationSectionEnabled,
} from './fines-section-permissions.utils';

const createUserStateWithPermissions = (permissionIds: readonly number[]): IOpalUserState => {
  const userState = structuredClone(OPAL_USER_STATE_MOCK);
  const [firstBusinessUnit, secondBusinessUnit] = userState.business_unit_users;

  userState.business_unit_users = [
    {
      ...firstBusinessUnit,
      permissions: permissionIds.map((permissionId) => ({
        permission_id: permissionId,
        permission_name: `Permission ${permissionId}`,
      })),
    },
    {
      ...secondBusinessUnit,
      permissions: permissionIds.map((permissionId) => ({
        permission_id: permissionId,
        permission_name: `Permission ${permissionId}`,
      })),
    },
  ];

  return userState;
};

describe('fines-section-permissions.utils', () => {
  it.each([
    { permissions: [25], enabled: true, expected: true },
    { permissions: [26], enabled: true, expected: true },
    { permissions: [25, 26], enabled: true, expected: true },
    { permissions: [16], enabled: true, expected: false },
    { permissions: [24], enabled: true, expected: false },
    { permissions: [25], enabled: false, expected: false },
    { permissions: [26], enabled: false, expected: false },
    { permissions: [25, 26], enabled: false, expected: false },
  ])(
    'checks Suspense-only Finance access for $permissions with flag $enabled',
    ({ permissions, enabled, expected }) => {
      const flags = getFeatureFlagReleaseState({ [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: enabled });
      expect(
        canAccessFinesPrimaryNavigationSection('finance', createUserStateWithPermissions(permissions), flags),
      ).toBe(expected);
    },
  );

  const navigationItems: readonly INavigationBarConfiguration[] = [
    { key: 'search', value: 'Search' },
    { key: 'accounts', value: 'Accounts' },
    { key: 'reports', value: 'Reports' },
  ];
  const navigationItemsWithAdministration: readonly INavigationBarConfiguration[] = [
    ...navigationItems,
    { key: 'administration', value: 'Administration' },
  ];

  const navigationItemsWithFinance: readonly INavigationBarConfiguration[] = [
    ...navigationItems,
    { key: 'finance', value: 'Finance' },
  ];

  const allReleaseFlagsEnabled = {
    [RELEASE_1A_FEATURE_FLAG]: true,
    [RELEASE_1A_1_1_FEATURE_FLAG]: true,
    [RELEASE_1A_1_2_FEATURE_FLAG]: true,
    [RELEASE_1A_1_3_FEATURE_FLAG]: true,
    [RELEASE_1B_FEATURE_FLAG]: true,
    [RELEASE_1B_1_1_FEATURE_FLAG]: true,
    [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true,
    [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: true,
    [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: true,
    [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: true,
    [RELEASE_1C_PAYMENT_FEATURE_FLAG]: true,
    [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: true,
    [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: true,
  };
  const release1aEnabled = { [RELEASE_1A_FEATURE_FLAG]: true };
  const release1bEnabled = { [RELEASE_1B_FEATURE_FLAG]: true };
  const release1bDisabled = { [RELEASE_1B_FEATURE_FLAG]: false };
  const release1aEnabledWithWriteOffDisabled = {
    [RELEASE_1A_FEATURE_FLAG]: true,
    [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false,
  };
  const release1aDisabledWithWriteOffEnabled = {
    [RELEASE_1A_FEATURE_FLAG]: false,
    [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true,
  };
  const release1aAndWriteOffEnabled = {
    [RELEASE_1A_FEATURE_FLAG]: true,
    [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true,
  };
  const release1cWriteOffEnabled = { [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true };
  const release1cReportingEnabled = { [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: true };
  const release1cReportingDisabled = { [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: false };
  const release1cAdministrationEnabled = { [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: true };
  const release1cAdministrationDisabled = { [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: false };
  const release1cFinancialMovementsEnabled = { [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: true };
  const release1cFinancialMovementsDisabled = { [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: false };
  const release1cBankingInterfacesEnabled = { [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: true };
  describe('getUserPermissionIds', () => {
    it('should deduplicate permission ids across business units', () => {
      const userState = createUserStateWithPermissions([SEARCH_PERMISSIONS[0], ACCOUNTS_PERMISSIONS[0]]);

      expect(getUserPermissionIds(userState)).toEqual([SEARCH_PERMISSIONS[0], ACCOUNTS_PERMISSIONS[0]]);
    });

    it('should return an empty array when user state is missing', () => {
      expect(getUserPermissionIds(null)).toEqual([]);
    });
  });

  describe('hasAnyPermission', () => {
    it('should return true when any required permission is present', () => {
      expect(hasAnyPermission([SEARCH_PERMISSIONS[0], ACCOUNTS_PERMISSIONS[0]], [999, ACCOUNTS_PERMISSIONS[0]])).toBe(
        true,
      );
    });

    it('should return false when none of the required permissions are present', () => {
      expect(hasAnyPermission([SEARCH_PERMISSIONS[0]], [ACCOUNTS_PERMISSIONS[0]])).toBe(false);
    });
  });

  describe('getFeatureFlagReleaseState', () => {
    it('should map raw feature flags into a release feature flag state', () => {
      expect(getFeatureFlagReleaseState(allReleaseFlagsEnabled)).toEqual(allReleaseFlagsEnabled);

      expect(getFeatureFlagReleaseState(release1aEnabled)).toEqual({
        [RELEASE_1A_FEATURE_FLAG]: true,
        [RELEASE_1A_1_1_FEATURE_FLAG]: false,
        [RELEASE_1A_1_2_FEATURE_FLAG]: false,
        [RELEASE_1A_1_3_FEATURE_FLAG]: false,
        [RELEASE_1B_FEATURE_FLAG]: false,
        [RELEASE_1B_1_1_FEATURE_FLAG]: false,
        [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false,
        [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: false,
        [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: false,
        [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: false,
        [RELEASE_1C_PAYMENT_FEATURE_FLAG]: false,
        [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false,
        [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: false,
      });

      expect(getFeatureFlagReleaseState(release1cWriteOffEnabled)).toEqual({
        [RELEASE_1A_FEATURE_FLAG]: false,
        [RELEASE_1A_1_1_FEATURE_FLAG]: false,
        [RELEASE_1A_1_2_FEATURE_FLAG]: false,
        [RELEASE_1A_1_3_FEATURE_FLAG]: false,
        [RELEASE_1B_FEATURE_FLAG]: false,
        [RELEASE_1B_1_1_FEATURE_FLAG]: false,
        [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true,
        [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: false,
        [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: false,
        [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: false,
        [RELEASE_1C_PAYMENT_FEATURE_FLAG]: false,
        [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false,
        [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: false,
      });

      expect(getFeatureFlagReleaseState(release1cReportingEnabled)).toEqual({
        [RELEASE_1A_FEATURE_FLAG]: false,
        [RELEASE_1A_1_1_FEATURE_FLAG]: false,
        [RELEASE_1A_1_2_FEATURE_FLAG]: false,
        [RELEASE_1A_1_3_FEATURE_FLAG]: false,
        [RELEASE_1B_FEATURE_FLAG]: false,
        [RELEASE_1B_1_1_FEATURE_FLAG]: false,
        [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false,
        [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: true,
        [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: false,
        [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: false,
        [RELEASE_1C_PAYMENT_FEATURE_FLAG]: false,
        [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false,
        [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: false,
      });

      expect(getFeatureFlagReleaseState(release1cAdministrationEnabled)).toEqual({
        [RELEASE_1A_FEATURE_FLAG]: false,
        [RELEASE_1A_1_1_FEATURE_FLAG]: false,
        [RELEASE_1A_1_2_FEATURE_FLAG]: false,
        [RELEASE_1A_1_3_FEATURE_FLAG]: false,
        [RELEASE_1B_FEATURE_FLAG]: false,
        [RELEASE_1B_1_1_FEATURE_FLAG]: false,
        [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false,
        [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: false,
        [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: true,
        [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: false,
        [RELEASE_1C_PAYMENT_FEATURE_FLAG]: false,
        [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false,
        [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: false,
      });

      expect(getFeatureFlagReleaseState(release1cFinancialMovementsEnabled)).toEqual({
        [RELEASE_1A_FEATURE_FLAG]: false,
        [RELEASE_1A_1_1_FEATURE_FLAG]: false,
        [RELEASE_1A_1_2_FEATURE_FLAG]: false,
        [RELEASE_1A_1_3_FEATURE_FLAG]: false,
        [RELEASE_1B_FEATURE_FLAG]: false,
        [RELEASE_1B_1_1_FEATURE_FLAG]: false,
        [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false,
        [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: false,
        [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: false,
        [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: true,
        [RELEASE_1C_PAYMENT_FEATURE_FLAG]: false,
        [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false,
        [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: false,
      });

      expect(getFeatureFlagReleaseState(release1cBankingInterfacesEnabled)).toEqual({
        [RELEASE_1A_FEATURE_FLAG]: false,
        [RELEASE_1A_1_1_FEATURE_FLAG]: false,
        [RELEASE_1A_1_2_FEATURE_FLAG]: false,
        [RELEASE_1A_1_3_FEATURE_FLAG]: false,
        [RELEASE_1B_FEATURE_FLAG]: false,
        [RELEASE_1B_1_1_FEATURE_FLAG]: false,
        [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false,
        [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: false,
        [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: false,
        [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: false,
        [RELEASE_1C_PAYMENT_FEATURE_FLAG]: false,
        [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: true,
        [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: false,
      });

      expect(getFeatureFlagReleaseState({})).toEqual({
        [RELEASE_1A_FEATURE_FLAG]: false,
        [RELEASE_1A_1_1_FEATURE_FLAG]: false,
        [RELEASE_1A_1_2_FEATURE_FLAG]: false,
        [RELEASE_1A_1_3_FEATURE_FLAG]: false,
        [RELEASE_1B_FEATURE_FLAG]: false,
        [RELEASE_1B_1_1_FEATURE_FLAG]: false,
        [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false,
        [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: false,
        [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: false,
        [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: false,
        [RELEASE_1C_PAYMENT_FEATURE_FLAG]: false,
        [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false,
        [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: false,
      });
    });
  });

  describe('getRequiredPermissionIdsForSection', () => {
    it('should return Search permissions when release-1b is enabled', () => {
      expect(getRequiredPermissionIdsForSection('search', release1bEnabled)).toEqual(SEARCH_PERMISSIONS);
    });

    it('should remove Search permissions when release-1b is disabled', () => {
      expect(getRequiredPermissionIdsForSection('search', release1bDisabled)).toEqual([]);
    });

    it('should return all Accounts permissions when the Accounts releases are enabled', () => {
      expect(
        getRequiredPermissionIdsForSection('accounts', {
          ...release1aAndWriteOffEnabled,
          ...release1cBankingInterfacesEnabled,
        }),
      ).toEqual(ACCOUNTS_PERMISSIONS);
    });

    it('should keep only draft Accounts permissions when release-1a is the only Accounts release enabled', () => {
      expect(getRequiredPermissionIdsForSection('accounts', release1aEnabledWithWriteOffDisabled)).toEqual([
        ACCOUNTS_PERMISSIONS[0],
        ACCOUNTS_PERMISSIONS[1],
      ]);
    });

    it('should keep consolidation Accounts permissions when release-1a is disabled and release-1c-write-off is enabled', () => {
      expect(
        getRequiredPermissionIdsForSection('accounts', {
          ...release1aDisabledWithWriteOffEnabled,
          ...release1cBankingInterfacesEnabled,
        }),
      ).toEqual([ACCOUNTS_PERMISSIONS[2]]);
    });

    it('should return Reports permissions when release-1c enforcement operational reporting is enabled', () => {
      expect(getRequiredPermissionIdsForSection('reports', release1cReportingEnabled)).toEqual(REPORTS_PERMISSIONS);
    });

    it('should remove Reports permissions when release-1c enforcement operational reporting is disabled', () => {
      expect(getRequiredPermissionIdsForSection('reports', release1cReportingDisabled)).toEqual([]);
    });

    it('should ignore an exclusion flag that has no configured permission ids', () => {
      const searchExclusions = FEATURE_FLAG_SECTION_PERMISSION_EXCLUSIONS.search as Record<
        string,
        readonly number[] | undefined
      >;
      const originalRelease1bExclusions = searchExclusions[RELEASE_1B_FEATURE_FLAG];
      searchExclusions[RELEASE_1B_FEATURE_FLAG] = undefined;

      try {
        expect(getRequiredPermissionIdsForSection('search', release1bDisabled)).toEqual(SEARCH_PERMISSIONS);
      } finally {
        searchExclusions[RELEASE_1B_FEATURE_FLAG] = originalRelease1bExclusions;
      }
    });

    it('should return all permissions when a restricted section has no exclusion configuration', () => {
      const originalSearchExclusions = FEATURE_FLAG_SECTION_PERMISSION_EXCLUSIONS.search;
      delete FEATURE_FLAG_SECTION_PERMISSION_EXCLUSIONS.search;

      try {
        expect(getRequiredPermissionIdsForSection('search', release1bDisabled)).toEqual(SEARCH_PERMISSIONS);
      } finally {
        FEATURE_FLAG_SECTION_PERMISSION_EXCLUSIONS.search = originalSearchExclusions;
      }
    });
  });

  describe('isFinesPrimaryNavigationSectionEnabled', () => {
    it('should allow Administration when release-1c administration is enabled', () => {
      expect(isFinesPrimaryNavigationSectionEnabled('administration', release1cAdministrationEnabled)).toBe(true);
    });

    it('should deny Administration navigation visibility when release-1c administration is disabled', () => {
      expect(isFinesPrimaryNavigationSectionEnabled('administration', release1cAdministrationDisabled)).toBe(false);
    });

    it('should allow Finance when release-1c financial movements is enabled', () => {
      expect(isFinesPrimaryNavigationSectionEnabled('finance', release1cFinancialMovementsEnabled)).toBe(true);
    });

    it('should not apply a whole-section flag restriction to Finance', () => {
      expect(isFinesPrimaryNavigationSectionEnabled('finance', release1cFinancialMovementsDisabled)).toBe(true);
    });
  });

  describe('canAccessFinesPrimaryNavigationSection', () => {
    it.each([
      {
        description: 'both flags are enabled',
        draftEnabled: true,
        bankingInterfacesEnabled: true,
        canAccessAccounts: true,
        landing: 'accounts',
      },
      {
        description: 'release-1a is disabled',
        draftEnabled: false,
        bankingInterfacesEnabled: true,
        canAccessAccounts: false,
        landing: 'finance',
      },
      {
        description: 'banking interfaces is disabled',
        draftEnabled: true,
        bankingInterfacesEnabled: false,
        canAccessAccounts: false,
        landing: 'finance',
      },
    ])(
      'should resolve Accounts availability for a fixed penalty publisher when $description',
      ({ draftEnabled, bankingInterfacesEnabled, canAccessAccounts, landing }) => {
        const userState = createUserStateWithPermissions([
          FINES_PERMISSIONS['publish-fixed-penalty'],
          FINES_PERMISSIONS['process-and-allocate-payments'],
        ]);
        const featureFlags = {
          [RELEASE_1A_FEATURE_FLAG]: draftEnabled,
          [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: bankingInterfacesEnabled,
          ...release1cFinancialMovementsEnabled,
        };

        expect(canAccessFinesPrimaryNavigationSection('accounts', userState, featureFlags)).toBe(canAccessAccounts);
        expect(getDashboardLandingType(navigationItemsWithFinance, userState, featureFlags)).toBe(landing);
      },
    );

    it('should deny restricted sections when the user lacks permissions', () => {
      expect(
        canAccessFinesPrimaryNavigationSection('search', createUserStateWithPermissions([]), release1bEnabled),
      ).toBe(false);
    });

    it('should allow Search with search permissions when release-1b is enabled', () => {
      expect(
        canAccessFinesPrimaryNavigationSection(
          'search',
          createUserStateWithPermissions([SEARCH_PERMISSIONS[0]]),
          release1bEnabled,
        ),
      ).toBe(true);
    });

    it('should deny Search with search permissions when release-1b is disabled', () => {
      expect(
        canAccessFinesPrimaryNavigationSection(
          'search',
          createUserStateWithPermissions([SEARCH_PERMISSIONS[0]]),
          release1bDisabled,
        ),
      ).toBe(false);
    });

    it('should allow Accounts with draft permissions when all release flags are enabled', () => {
      expect(
        canAccessFinesPrimaryNavigationSection(
          'accounts',
          createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[0]]),
          allReleaseFlagsEnabled,
        ),
      ).toBe(true);
    });

    it('should deny Accounts with draft-only permissions when release-1a is disabled', () => {
      expect(
        canAccessFinesPrimaryNavigationSection(
          'accounts',
          createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[0]]),
          release1aDisabledWithWriteOffEnabled,
        ),
      ).toBe(false);
    });

    it('should allow Accounts with consolidation permissions when release-1c-write-off is enabled', () => {
      expect(
        canAccessFinesPrimaryNavigationSection(
          'accounts',
          createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[2]]),
          release1aDisabledWithWriteOffEnabled,
        ),
      ).toBe(true);
    });

    it('should deny Accounts with consolidation-only permissions when release-1c-write-off is disabled', () => {
      expect(
        canAccessFinesPrimaryNavigationSection(
          'accounts',
          createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[2]]),
          release1aEnabledWithWriteOffDisabled,
        ),
      ).toBe(false);
    });

    it('should allow Reports when release-1c enforcement operational reporting is enabled and the user has a report permission', () => {
      expect(
        canAccessFinesPrimaryNavigationSection(
          'reports',
          createUserStateWithPermissions([REPORTS_PERMISSIONS[0]]),
          release1cReportingEnabled,
        ),
      ).toBe(true);
    });

    it('should deny Reports when release-1c enforcement operational reporting is disabled', () => {
      expect(
        canAccessFinesPrimaryNavigationSection(
          'reports',
          createUserStateWithPermissions([REPORTS_PERMISSIONS[0]]),
          release1cReportingDisabled,
        ),
      ).toBe(false);
    });

    it('should allow Administration without permissions when release-1c administration is enabled', () => {
      expect(canAccessFinesPrimaryNavigationSection('administration', null, release1cAdministrationEnabled)).toBe(true);
    });

    it('should deny Administration access when release-1c administration is disabled', () => {
      expect(
        canAccessFinesPrimaryNavigationSection(
          'administration',
          createUserStateWithPermissions([SEARCH_PERMISSIONS[0]]),
          release1cAdministrationDisabled,
        ),
      ).toBe(false);
    });

    it('should require Finance permissions even when financial movements is enabled', () => {
      expect(canAccessFinesPrimaryNavigationSection('finance', null, release1cFinancialMovementsEnabled)).toBe(false);
    });

    it('should deny Finance access when release-1c financial movements is disabled', () => {
      expect(
        canAccessFinesPrimaryNavigationSection(
          'finance',
          createUserStateWithPermissions([SEARCH_PERMISSIONS[0]]),
          release1cFinancialMovementsDisabled,
        ),
      ).toBe(false);
    });
  });

  it.each([
    {
      name: 'Cash enabled',
      permission: FINES_PERMISSIONS['process-and-allocate-payments'],
      cash: true,
      banking: false,
      allowed: true,
    },
    {
      name: 'Cash disabled',
      permission: FINES_PERMISSIONS['process-and-allocate-payments'],
      cash: false,
      banking: true,
      allowed: false,
    },
    {
      name: 'view banking without Cash',
      permission: FINES_PERMISSIONS['view-interface-files'],
      cash: false,
      banking: true,
      allowed: true,
    },
    {
      name: 'create banking without Cash',
      permission: FINES_PERMISSIONS['create-interface-files'],
      cash: false,
      banking: true,
      allowed: true,
    },
    {
      name: 'banking disabled',
      permission: FINES_PERMISSIONS['view-interface-files'],
      cash: true,
      banking: false,
      allowed: false,
    },
    {
      name: 'no enabled features',
      permission: FINES_PERMISSIONS['process-and-allocate-payments'],
      cash: false,
      banking: false,
      allowed: false,
    },
    {
      name: 'unrelated permission',
      permission: FINES_PERMISSIONS['search-and-view-accounts'],
      cash: true,
      banking: true,
      allowed: false,
    },
  ])('filters Finance access and navigation for $name', ({ permission, cash, banking, allowed }) => {
    const user = createUserStateWithPermissions([permission]);
    const flags = {
      [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: cash,
      [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: banking,
    };
    expect(canAccessFinesPrimaryNavigationSection('finance', user, flags)).toBe(allowed);
    expect(getAccessiblePrimaryNavigationItems([{ key: 'finance', value: 'Finance' }], user, flags)).toEqual(
      allowed ? [{ key: 'finance', value: 'Finance' }] : [],
    );
  });

  describe('getAccessiblePrimaryNavigationItems', () => {
    it('should filter navigation items down to the sections the user can access', () => {
      const userState = createUserStateWithPermissions([SEARCH_PERMISSIONS[0]]);

      expect(getAccessiblePrimaryNavigationItems(navigationItems, userState, release1bEnabled)).toEqual([
        { key: 'search', value: 'Search' },
      ]);
    });

    it('should remove Search for search users when release-1b is disabled', () => {
      const userState = createUserStateWithPermissions([SEARCH_PERMISSIONS[0]]);

      expect(getAccessiblePrimaryNavigationItems(navigationItems, userState, release1bDisabled)).toEqual([]);
    });

    it('should remove Accounts for draft-only users when release-1a is disabled', () => {
      const userState = createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[0]]);

      expect(
        getAccessiblePrimaryNavigationItems(navigationItems, userState, release1aDisabledWithWriteOffEnabled),
      ).toEqual([]);
    });

    it('should remove Accounts for consolidation-only users when release-1c-write-off is disabled', () => {
      const userState = createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[2]]);

      expect(
        getAccessiblePrimaryNavigationItems(navigationItems, userState, release1aEnabledWithWriteOffDisabled),
      ).toEqual([]);
    });

    it('should remove Reports when release-1c enforcement operational reporting is disabled', () => {
      const userState = createUserStateWithPermissions([REPORTS_PERMISSIONS[0]]);

      expect(getAccessiblePrimaryNavigationItems(navigationItems, userState, release1cReportingDisabled)).toEqual([]);
    });

    it('should skip Reports when release-1c enforcement operational reporting is disabled', () => {
      const userState = createUserStateWithPermissions([REPORTS_PERMISSIONS[0]]);

      expect(getFirstAccessibleDashboardType(navigationItems, userState, release1cReportingDisabled)).toBe(
        DASHBOARD_PAGE_DEFAULT_TAB,
      );
    });

    it('should keep Administration when release-1c administration is enabled', () => {
      expect(
        getAccessiblePrimaryNavigationItems(navigationItemsWithAdministration, null, allReleaseFlagsEnabled),
      ).toEqual([{ key: 'administration', value: 'Administration' }]);
    });

    it('should remove Administration when release-1c administration is disabled', () => {
      expect(
        getAccessiblePrimaryNavigationItems(navigationItemsWithAdministration, null, release1cAdministrationDisabled),
      ).toEqual([]);
    });

    it('should keep Finance when release-1c financial movements is enabled', () => {
      expect(
        getAccessiblePrimaryNavigationItems(
          navigationItemsWithFinance,
          createUserStateWithPermissions([FINES_PERMISSIONS['process-and-allocate-payments']]),
          allReleaseFlagsEnabled,
        ),
      ).toEqual([{ key: 'finance', value: 'Finance' }]);
    });

    it('should remove Finance when release-1c financial movements is disabled', () => {
      expect(
        getAccessiblePrimaryNavigationItems(navigationItemsWithFinance, null, release1cFinancialMovementsDisabled),
      ).toEqual([]);
    });
  });

  describe('getDashboardLandingType', () => {
    it('should prefer the configured landing priority over navigation order', () => {
      const userState = createUserStateWithPermissions([SEARCH_PERMISSIONS[0], ACCOUNTS_PERMISSIONS[0]]);

      expect(
        getDashboardLandingType(navigationItems, userState, {
          [RELEASE_1A_FEATURE_FLAG]: true,
          [RELEASE_1B_FEATURE_FLAG]: true,
        }),
      ).toBe('search');
    });

    it('should fall back to the first accessible navigation item when no priority section is available', () => {
      const financeItems: readonly INavigationBarConfiguration[] = [{ key: 'finance', value: 'Finance' }];

      expect(
        getDashboardLandingType(
          financeItems,
          createUserStateWithPermissions([FINES_PERMISSIONS['process-and-allocate-payments']]),
          release1cFinancialMovementsEnabled,
        ),
      ).toBe('finance');
    });

    it('should fall back to the default dashboard tab when there are no accessible items', () => {
      expect(getDashboardLandingType([], createUserStateWithPermissions([]))).toBe(DASHBOARD_PAGE_DEFAULT_TAB);
    });

    it('should land on Finance instead of Reports when release-1c enforcement operational reporting is disabled', () => {
      const navigationItemsWithFinance: readonly INavigationBarConfiguration[] = [
        { key: 'reports', value: 'Reports' },
        { key: 'finance', value: 'Finance' },
      ];

      expect(
        getDashboardLandingType(
          navigationItemsWithFinance,
          createUserStateWithPermissions([REPORTS_PERMISSIONS[0], FINES_PERMISSIONS['process-and-allocate-payments']]),
          {
            ...release1cReportingDisabled,
            ...release1cFinancialMovementsEnabled,
          },
        ),
      ).toBe('finance');
    });

    it('should skip Accounts landing for draft-only users when release-1a is disabled', () => {
      const navigationItemsWithFinance: readonly INavigationBarConfiguration[] = [
        { key: 'accounts', value: 'Accounts' },
        { key: 'finance', value: 'Finance' },
      ];

      expect(
        getDashboardLandingType(
          navigationItemsWithFinance,
          createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[0], FINES_PERMISSIONS['process-and-allocate-payments']]),
          {
            ...release1aDisabledWithWriteOffEnabled,
            ...release1cFinancialMovementsEnabled,
          },
        ),
      ).toBe('finance');
    });

    it('should skip Accounts landing for consolidation-only users when release-1c-write-off is disabled', () => {
      const navigationItemsWithFinance: readonly INavigationBarConfiguration[] = [
        { key: 'accounts', value: 'Accounts' },
        { key: 'finance', value: 'Finance' },
      ];

      expect(
        getDashboardLandingType(
          navigationItemsWithFinance,
          createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[2], FINES_PERMISSIONS['process-and-allocate-payments']]),
          {
            ...release1aEnabledWithWriteOffDisabled,
            ...release1cFinancialMovementsEnabled,
          },
        ),
      ).toBe('finance');
    });

    it('should skip Search landing when release-1b is disabled', () => {
      const userState = createUserStateWithPermissions([SEARCH_PERMISSIONS[0], ACCOUNTS_PERMISSIONS[0]]);

      expect(
        getDashboardLandingType(navigationItems, userState, {
          [RELEASE_1A_FEATURE_FLAG]: true,
          [RELEASE_1B_FEATURE_FLAG]: false,
        }),
      ).toBe('accounts');
    });
  });

  describe('filterDashboardConfigByFeatureFlags', () => {
    it('should include Fixed penalty uploads when release-1a and banking interfaces are enabled', () => {
      const filteredConfig = filterDashboardConfigByFeatureFlags(DASHBOARD_PAGE_CONFIGURATION_MAP.accounts, {
        ...release1aEnabledWithWriteOffDisabled,
        ...release1cBankingInterfacesEnabled,
      });
      const draftGroup = filteredConfig.groups.find((group) => group.id === 'draft-accounts');
      const fixedPenaltyLinks = draftGroup?.links.filter((link) => link.id === 'finesFpuLink');

      expect(fixedPenaltyLinks).toMatchObject([{ permissionIds: [FINES_PERMISSIONS['publish-fixed-penalty']] }]);
    });

    it.each([
      ['disabled', { [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false }],
      ['missing', {}],
    ] as const)(
      'should hide only Fixed penalty uploads when the banking interfaces release flag is %s',
      (_description, bankingInterfacesFlags) => {
        const filteredConfig = filterDashboardConfigByFeatureFlags(DASHBOARD_PAGE_CONFIGURATION_MAP.accounts, {
          ...release1aAndWriteOffEnabled,
          ...bankingInterfacesFlags,
        });

        expect(filteredConfig.groups.map((group) => group.id)).toEqual(['draft-accounts', 'account-management']);
        expect(filteredConfig.groups.flatMap((group) => group.links.map((link) => link.id))).toEqual([
          'finesCavInputterLink',
          'finesCavCheckerLink',
          'finesConsolidationLink',
        ]);
      },
    );

    it('should keep feature flag dashboard groups when the matching releases are enabled', () => {
      expect(
        filterDashboardConfigByFeatureFlags(DASHBOARD_PAGE_CONFIGURATION_MAP.accounts, allReleaseFlagsEnabled),
      ).toEqual(DASHBOARD_PAGE_CONFIGURATION_MAP.accounts);
    });

    it('should remove the draft accounts group including Fixed penalty uploads when release-1a is disabled', () => {
      const filteredConfig = filterDashboardConfigByFeatureFlags(DASHBOARD_PAGE_CONFIGURATION_MAP.accounts, {
        ...release1aDisabledWithWriteOffEnabled,
        ...release1cBankingInterfacesEnabled,
      });

      expect(filteredConfig.groups.map((group) => group.id)).toEqual(['account-management']);
      expect(filteredConfig.groups.flatMap((group) => group.links.map((link) => link.id))).toEqual([
        'finesConsolidationLink',
      ]);
    });

    it('should remove account management dashboard groups when release-1c-write-off is disabled', () => {
      const filteredConfig = filterDashboardConfigByFeatureFlags(
        DASHBOARD_PAGE_CONFIGURATION_MAP.accounts,
        release1aEnabledWithWriteOffDisabled,
      );

      expect(filteredConfig.groups.map((group) => group.id)).not.toContain('account-management');
    });

    it('should keep Reports dashboard content when release-1c enforcement operational reporting is enabled', () => {
      expect(
        filterDashboardConfigByFeatureFlags(DASHBOARD_PAGE_CONFIGURATION_MAP.reports, release1cReportingEnabled),
      ).toEqual(DASHBOARD_PAGE_CONFIGURATION_MAP.reports);
    });

    it('should remove Reports dashboard content when release-1c enforcement operational reporting is disabled', () => {
      expect(
        filterDashboardConfigByFeatureFlags(DASHBOARD_PAGE_CONFIGURATION_MAP.reports, release1cReportingDisabled),
      ).toEqual({
        ...DASHBOARD_PAGE_CONFIGURATION_MAP.reports,
        highlights: [],
        groups: [],
      });
    });

    it('should keep Administration dashboard content when release-1c administration is enabled', () => {
      expect(
        filterDashboardConfigByFeatureFlags(
          DASHBOARD_PAGE_CONFIGURATION_MAP.administration,
          release1cAdministrationEnabled,
        ),
      ).toEqual(DASHBOARD_PAGE_CONFIGURATION_MAP.administration);
    });

    it('should remove Administration dashboard content when release-1c administration is disabled', () => {
      expect(
        filterDashboardConfigByFeatureFlags(
          DASHBOARD_PAGE_CONFIGURATION_MAP.administration,
          release1cAdministrationDisabled,
        ),
      ).toEqual({
        ...DASHBOARD_PAGE_CONFIGURATION_MAP.administration,
        groups: [],
      });
    });

    it('should keep Finance dashboard content when release-1c financial movements is enabled', () => {
      expect(
        filterDashboardConfigByFeatureFlags(DASHBOARD_PAGE_CONFIGURATION_MAP.finance, {
          ...release1cFinancialMovementsEnabled,
          ...release1cBankingInterfacesEnabled,
          [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: true,
        }),
      ).toEqual(DASHBOARD_PAGE_CONFIGURATION_MAP.finance);
    });

    it('should remove Cash and Banking Interfaces while retaining Suspense when their release flags are disabled', () => {
      const config = filterDashboardConfigByFeatureFlags(DASHBOARD_PAGE_CONFIGURATION_MAP.finance, {
        ...release1cFinancialMovementsDisabled,
        [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false,
        [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: true,
      });

      expect(config.groups.map((group) => group.id)).toEqual(['suspense']);
    });
  });
});
