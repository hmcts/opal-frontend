import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardComponent } from './dashboard.component';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardPage } from '@hmcts/opal-frontend-common/pages/dashboard-page';
import { By } from '@angular/platform-browser';
import { DASHBOARD_PAGE_CONFIGURATION_MAP } from './constants/dashboard-config.constant';
import { DASHBOARD_CONFIG_DEFAULT_DASHBOARD } from './constants/dashboard-config-default-dashboard.constant';
import { DASHBOARD_PAGE_DEFAULT_TAB } from './constants/dashboard-config-default-tab.constant';
import { PermissionsService } from '@hmcts/opal-frontend-common/services/permissions-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { createSpyObj } from '@app/testing/create-spy-obj.helper';
import { FINES_PERMISSIONS } from '@app/constants/fines-permissions.constant';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { IS_LEGACY_MODE_FEATURE_FLAG } from '@app/flows/fines/constants/environment-feature-flags.constant';
import {
  RELEASE_1A_FEATURE_FLAG,
  RELEASE_1A_1_2_FEATURE_FLAG,
  RELEASE_1A_1_3_FEATURE_FLAG,
  RELEASE_1C_ADMINISTRATION_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
  RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG,
  RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG,
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
  RELEASE_1C_SUSPENSE_FEATURE_FLAG,
} from '@app/flows/fines/constants/release-feature-flags.constant';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let dashboardTypeParamMapSubject: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let permissionsServiceMock: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let globalStoreMock: any;

  const DEFAULT_RELEASE_FEATURE_FLAGS = {
    [RELEASE_1A_FEATURE_FLAG]: true,
    [RELEASE_1A_1_3_FEATURE_FLAG]: true,
    [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true,
    [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: true,
    [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: true,
    [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: true,
    [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: true,
    [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: true,
  };

  const setupComponent = () => {
    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  beforeEach(async () => {
    dashboardTypeParamMapSubject = new BehaviorSubject(convertToParamMap({ dashboardType: 'accounts' }));
    permissionsServiceMock = createSpyObj('PermissionsService', ['getUniquePermissions']);
    permissionsServiceMock.getUniquePermissions.mockReturnValue([101, 202, 303]);
    globalStoreMock = {
      userState: () => null,
      featureFlags: vi.fn().mockReturnValue(DEFAULT_RELEASE_FEATURE_FLAGS),
    };

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: dashboardTypeParamMapSubject.asObservable(),
          },
        },
        { provide: PermissionsService, useValue: permissionsServiceMock },
        { provide: GlobalStore, useValue: globalStoreMock },
      ],
    }).compileComponents();
  });

  it.each([
    { name: 'enabled', flags: { [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: true }, visible: true },
    { name: 'disabled', flags: { [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: false }, visible: false },
    { name: 'missing', flags: {}, visible: false },
  ])('should render the Suspense heading and link only when the flag is enabled ($name)', ({ flags, visible }) => {
    permissionsServiceMock.getUniquePermissions.mockReturnValue([FINES_PERMISSIONS['view-suspense-items']]);
    globalStoreMock.featureFlags.mockReturnValue({
      [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: true,
      [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: true,
      ...flags,
    });
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    setupComponent();

    const element: HTMLElement = fixture.nativeElement;
    const suspenseHeading = Array.from(element.querySelectorAll('h2')).find(
      (heading) => heading.textContent?.trim() === 'Suspense',
    );
    const suspenseLink = element.querySelector('a[href="/fines/suspense-item/search"]');
    expect(Boolean(suspenseHeading)).toBe(visible);
    expect(Boolean(suspenseLink)).toBe(visible);
    expect(component.resolvedConfig().groups.map((group) => group.id)).toEqual(
      visible ? ['suspense', 'cash', 'bankingInterfaces'] : ['cash', 'bankingInterfaces'],
    );
  });

  it.each([
    { name: 'View only', permissions: [25], visible: true },
    { name: 'Manage only', permissions: [26], visible: true },
    { name: 'both', permissions: [25, 26], visible: true },
    { name: 'APR only', permissions: [24], visible: false },
    { name: 'Cash only', permissions: [16], visible: false },
  ])('filters the Suspense heading and link for $name', ({ permissions, visible }) => {
    permissionsServiceMock.getUniquePermissions.mockReturnValue(permissions);
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    setupComponent();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelectorAll('a[href="/fines/suspense-item/search"]')).toHaveLength(visible ? 1 : 0);
    expect(
      Array.from(element.querySelectorAll('h2')).some((heading) => heading.textContent?.trim() === 'Suspense'),
    ).toBe(visible);
  });

  it('should create', () => {
    setupComponent();

    expect(component).toBeTruthy();
  });

  it.each([
    { enabled: true, legacyMode: true, permissions: [35], visible: true },
    { enabled: true, legacyMode: true, permissions: [17], visible: false },
    { enabled: false, legacyMode: true, permissions: [35], visible: false },
    { enabled: true, legacyMode: false, permissions: [35], visible: false },
    { enabled: true, legacyMode: undefined, permissions: [35], visible: false },
  ])(
    'shows the role mapping upload link for release enabled=$enabled, legacy mode=$legacyMode and permissions=$permissions',
    ({ enabled, legacyMode, permissions, visible }) => {
      permissionsServiceMock.getUniquePermissions.mockReturnValue(permissions);
      globalStoreMock.featureFlags.mockReturnValue({
        ...DEFAULT_RELEASE_FEATURE_FLAGS,
        [RELEASE_1A_1_2_FEATURE_FLAG]: !enabled,
        [RELEASE_1A_1_3_FEATURE_FLAG]: enabled,
        ...(legacyMode === undefined ? {} : { [IS_LEGACY_MODE_FEATURE_FLAG]: legacyMode }),
      });
      dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'administration' }));
      setupComponent();

      const element: HTMLElement = fixture.nativeElement;
      const link = element.querySelector('a[href="/fines/upload-role-mapping-file"]');
      expect(link?.textContent?.trim()).toBe(visible ? 'Upload role mapping file' : undefined);
    },
  );

  it('renders Manage Suspense Items under Suspense before the Cash section', () => {
    permissionsServiceMock.getUniquePermissions.mockReturnValue([
      FINES_PERMISSIONS['process-and-allocate-payments'],
      FINES_PERMISSIONS['view-suspense-items'],
    ]);
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    setupComponent();

    const element: HTMLElement = fixture.nativeElement;
    const headings = Array.from(element.querySelectorAll('h2')).map((heading) => heading.textContent?.trim());
    const link = element.querySelector<HTMLAnchorElement>('a[href="/fines/suspense-item/search"]');

    expect(headings.slice(0, 2)).toEqual(['Suspense', 'Cash']);
    expect(link?.textContent?.trim()).toBe('Manage Suspense Items');
    expect(link?.target).not.toBe('_blank');
  });

  it('should resolve the reports config for the reports dashboard type', () => {
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'reports' }));
    fixture.detectChanges();

    expect(component.resolvedConfig()).toEqual(DASHBOARD_PAGE_CONFIGURATION_MAP.reports);
  });

  it('should group and order the existing Accounts links when the releases are enabled', () => {
    setupComponent();

    expect(
      component.resolvedConfig().groups.map((group) => ({
        title: group.title,
        links: group.links.map((link) => link.text),
      })),
    ).toEqual([
      { title: 'Create accounts', links: ['Create accounts', 'Review accounts', 'Fixed penalty uploads'] },
      { title: 'Manage accounts', links: ['Consolidate accounts'] },
    ]);
  });

  it('should remove the Create accounts section when release-1a is disabled', () => {
    globalStoreMock.featureFlags.mockReturnValue({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1A_FEATURE_FLAG]: false,
    });
    setupComponent();

    expect(component.resolvedConfig().groups.flatMap((group) => group.links.map((link) => link.id))).toEqual([
      'finesConsolidationLink',
    ]);
  });

  it('should remove the Create accounts section when release-1a is missing', () => {
    globalStoreMock.featureFlags.mockReturnValue({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
    setupComponent();

    expect(component.resolvedConfig().groups.map((group) => group.title)).toEqual(['Manage accounts']);
  });

  it('should remove account management from the accounts config when release-1c-write-off is disabled', () => {
    globalStoreMock.featureFlags.mockReturnValue({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false,
    });
    setupComponent();

    expect(component.resolvedConfig()).toEqual({
      ...DASHBOARD_PAGE_CONFIGURATION_MAP.accounts,
      groups: DASHBOARD_PAGE_CONFIGURATION_MAP.accounts.groups.filter((group) => group.id !== 'account-management'),
    });
    expect(component.resolvedConfig().groups.map((group) => group.id)).not.toContain('account-management');
  });

  it('should remove reports content for the reports dashboard when release-1c enforcement operational reporting is disabled', () => {
    globalStoreMock.featureFlags.mockReturnValue({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: false,
    });
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'reports' }));
    fixture.detectChanges();

    expect(component.resolvedConfig()).toEqual({
      ...DASHBOARD_PAGE_CONFIGURATION_MAP.reports,
      highlights: [],
      groups: [],
    });
  });

  it.each([
    { scenario: 'an empty flag object', flags: {} },
    { scenario: 'null flags', flags: null },
    { scenario: 'undefined flags', flags: undefined },
  ])('should remove both Accounts sections for $scenario', ({ flags }) => {
    globalStoreMock.featureFlags.mockReturnValue(flags);
    setupComponent();

    expect(component.resolvedConfig().groups).toEqual([]);
  });

  it('should remove reports config from the reports dashboard when release-1c enforcement operational reporting is disabled', () => {
    globalStoreMock.featureFlags.mockReturnValue({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: false,
    });
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'reports' }));
    fixture.detectChanges();

    expect(component.resolvedConfig()).toEqual({
      ...DASHBOARD_PAGE_CONFIGURATION_MAP.reports,
      highlights: [],
      groups: [],
    });
  });

  it('should resolve the full administration config in legacy mode when its release flags are enabled', () => {
    globalStoreMock.featureFlags.mockReturnValue({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [IS_LEGACY_MODE_FEATURE_FLAG]: true,
    });
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'administration' }));
    fixture.detectChanges();

    expect(component.resolvedConfig()).toEqual(DASHBOARD_PAGE_CONFIGURATION_MAP.administration);
    expect(component.resolvedConfig().groups.map((group) => group.id)).toContain('administration-placeholder');
  });

  it('should remove administration content when release-1c-administration is disabled', () => {
    globalStoreMock.featureFlags.mockReturnValue({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: false,
    });
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'administration' }));
    fixture.detectChanges();

    expect(component.resolvedConfig()).toEqual({
      ...DASHBOARD_PAGE_CONFIGURATION_MAP.administration,
      groups: [],
    });
  });

  it('should resolve the finance config when release-1c-financial-movements is enabled', () => {
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    fixture.detectChanges();

    expect(component.resolvedConfig()).toEqual(DASHBOARD_PAGE_CONFIGURATION_MAP.finance);
    expect(component.resolvedConfig().groups.map((group) => group.id)).toContain('cash');
    expect(component.resolvedConfig().groups.map((group) => group.id)).toContain('bankingInterfaces');
  });

  it('should remove finance content when release-1c-financial-movements is disabled', () => {
    globalStoreMock.featureFlags.mockReturnValue({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: false,
    });
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    fixture.detectChanges();

    expect(component.resolvedConfig()).toEqual({
      ...DASHBOARD_PAGE_CONFIGURATION_MAP.finance,
      groups: DASHBOARD_PAGE_CONFIGURATION_MAP.finance.groups.filter((group) => group.id !== 'cash'),
    });
    expect(component.resolvedConfig().groups.map((group) => group.id)).not.toContain('cash');
  });

  it('should remove banking interfaces content when release-1c-banking-interfaces is disabled', () => {
    globalStoreMock.featureFlags.mockReturnValue({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false,
    });
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    fixture.detectChanges();

    expect(component.resolvedConfig()).toEqual({
      ...DASHBOARD_PAGE_CONFIGURATION_MAP.finance,
      groups: DASHBOARD_PAGE_CONFIGURATION_MAP.finance.groups.filter((group) => group.id !== 'bankingInterfaces'),
    });
    expect(component.resolvedConfig().groups.map((group) => group.id)).not.toContain('bankingInterfaces');
  });

  it('should resolve the banking interfaces config when release-1c-banking-interfaces is enabled', () => {
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    fixture.detectChanges();

    expect(component.resolvedConfig()).toEqual(DASHBOARD_PAGE_CONFIGURATION_MAP.finance);
    expect(component.resolvedConfig().groups.map((group) => group.id)).toContain('bankingInterfaces');
  });

  it('should render the inbound and outbound links and hide upload when the user has view-interface-files permission only', () => {
    permissionsServiceMock.getUniquePermissions.mockReturnValue([FINES_PERMISSIONS['view-interface-files']]);
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    fixture.detectChanges();

    const renderedText = fixture.nativeElement.textContent as string;

    expect(renderedText).toContain('Inbound files');
    expect(renderedText).toContain('Outbound files');
    expect(renderedText).not.toContain('Upload variant banking files');
    expect(fixture.nativeElement.querySelector('#finesFinanceInboundFilesLink').getAttribute('href')).toBe(
      '/fines/finance/inbound-files/search',
    );
    expect(fixture.nativeElement.querySelector('#finesFinanceOutboundFilesLink').getAttribute('href')).toBe(
      '/fines/finance/outbound-files/search',
    );
  });

  it('should render all banking interface links when the user has both banking interface permissions', () => {
    permissionsServiceMock.getUniquePermissions.mockReturnValue([
      FINES_PERMISSIONS['view-interface-files'],
      FINES_PERMISSIONS['upload-variant-banking-files'],
    ]);
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    setupComponent();

    const renderedText = fixture.nativeElement.textContent as string;

    expect(renderedText).toContain('Inbound files');
    expect(renderedText).toContain('Outbound files');
    expect(renderedText).toContain('Upload variant banking files');
    expect(fixture.nativeElement.querySelector('#finesFinanceUploadVariantBankingFilesLink').getAttribute('href')).toBe(
      '/fines/finance/variant-banking-files/upload',
    );
  });

  it('should hide banking interface links when the user lacks view and upload variant banking files permissions', () => {
    permissionsServiceMock.getUniquePermissions.mockReturnValue([]);
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    setupComponent();

    const renderedText = fixture.nativeElement.textContent as string;

    expect(renderedText).not.toContain('Inbound files');
    expect(renderedText).not.toContain('Outbound files');
    expect(renderedText).not.toContain('Upload variant banking files');
  });

  it('should render only the upload variant banking files link when the user has permission 27 only', () => {
    permissionsServiceMock.getUniquePermissions.mockReturnValue([27]);
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    setupComponent();

    const renderedText = fixture.nativeElement.textContent as string;

    expect(renderedText).not.toContain('Inbound files');
    expect(renderedText).not.toContain('Outbound files');
    expect(renderedText).toContain('Upload variant banking files');
  });

  it.each([
    { permissionIds: [FINES_PERMISSIONS['create-interface-files']], canViewFiles: false },
    {
      permissionIds: [FINES_PERMISSIONS['view-interface-files'], FINES_PERMISSIONS['create-interface-files']],
      canViewFiles: true,
    },
  ])(
    'should hide upload for legacy Create Interface Files permissions $permissionIds',
    ({ permissionIds, canViewFiles }) => {
      permissionsServiceMock.getUniquePermissions.mockReturnValue(permissionIds);
      dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
      setupComponent();

      expect(fixture.nativeElement.querySelector('#finesFinanceUploadVariantBankingFilesLink')).toBeNull();
      expect(fixture.nativeElement.querySelector('#finesFinanceInboundFilesLink') !== null).toBe(canViewFiles);
      expect(fixture.nativeElement.querySelector('#finesFinanceOutboundFilesLink') !== null).toBe(canViewFiles);
    },
  );

  it('should render the manual cash input link when the user has process and allocate payments permission', () => {
    permissionsServiceMock.getUniquePermissions.mockReturnValue([FINES_PERMISSIONS['process-and-allocate-payments']]);
    setupComponent();

    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    fixture.detectChanges();

    const renderedText = fixture.nativeElement.textContent as string;
    const automaticCashInputLink = fixture.nativeElement.querySelector('#automaticCashInputLink') as HTMLAnchorElement;

    expect(renderedText).toContain('Cash');
    expect(renderedText).toContain('Automatic Cash Input');
    expect(renderedText).toContain('Manual cash input');
    expect(automaticCashInputLink.getAttribute('href')).toBe(
      `/${FINES_ROUTING_PATHS.root}/${FINES_ROUTING_PATHS.children.autoPaymentIn.root}/${FINES_ROUTING_PATHS.children.autoPaymentIn.children.selectBusinessUnits}`,
    );
  });

  it('should hide the manual cash input link when the user lacks process and allocate payments permission', () => {
    permissionsServiceMock.getUniquePermissions.mockReturnValue([]);
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'finance' }));
    fixture.detectChanges();

    const renderedText = fixture.nativeElement.textContent as string;

    expect(renderedText).not.toContain('Automatic Cash Input');
    expect(renderedText).not.toContain('Manual cash input');
  });

  it('should fall back to the default config for an unknown dashboard type', () => {
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'unknown' }));
    fixture.detectChanges();

    expect(component.resolvedConfig()).toEqual(DASHBOARD_CONFIG_DEFAULT_DASHBOARD);
  });

  it('should use the hard-coded default dashboard config when the default tab map entry is missing', () => {
    setupComponent();
    const dashboardConfigMap = DASHBOARD_PAGE_CONFIGURATION_MAP as Partial<typeof DASHBOARD_PAGE_CONFIGURATION_MAP>;
    const originalDefaultConfig = dashboardConfigMap[DASHBOARD_PAGE_DEFAULT_TAB];

    delete dashboardConfigMap[DASHBOARD_PAGE_DEFAULT_TAB];

    try {
      dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'unknown' }));
      fixture.detectChanges();

      expect(component.resolvedConfig()).toEqual(DASHBOARD_CONFIG_DEFAULT_DASHBOARD);
    } finally {
      dashboardConfigMap[DASHBOARD_PAGE_DEFAULT_TAB] = originalDefaultConfig;
    }
  });

  it('should render the dashboard page with the resolved dashboard config', () => {
    setupComponent();
    dashboardTypeParamMapSubject.next(convertToParamMap({ dashboardType: 'reports' }));
    fixture.detectChanges();

    const dashboardPageDebugElement = fixture.debugElement.query(By.directive(DashboardPage));
    const dashboardPageComponent = dashboardPageDebugElement.componentInstance as DashboardPage;
    const dashboardTitle = fixture.nativeElement.querySelector('.govuk-heading-l') as HTMLHeadingElement;

    expect(dashboardPageComponent.dashboardConfig).toEqual(DASHBOARD_PAGE_CONFIGURATION_MAP.reports);
    expect(dashboardTitle.textContent?.trim()).toBe(DASHBOARD_PAGE_CONFIGURATION_MAP.reports.title);
  });
});
