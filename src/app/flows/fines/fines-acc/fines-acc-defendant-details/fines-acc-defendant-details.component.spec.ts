import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FinesAccDefendantDetailsComponent } from './fines-acc-defendant-details.component';
import { Router, ActivatedRoute, ActivatedRouteSnapshot, convertToParamMap } from '@angular/router';
import { FinesAccDefendantDetailsAtAGlanceTabComponent } from './fines-acc-defendant-details-at-a-glance-tab/fines-acc-defendant-details-at-a-glance-tab.component';
import {
  MojSubNavigationComponent,
  MojSubNavigationItemComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-sub-navigation';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from './mocks/fines-acc-defendant-details-header.mock';
import { NEVER, of, Subject, throwError } from 'rxjs';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-at-a-glance.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-account-party.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-enforcement-tab-ref-data.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-payment-terms-latest.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-history-and-notes-tab-ref-data.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';
import { FinesAccPayloadService } from '../services/fines-acc-payload.service';
import { MOCK_FINES_ACCOUNT_STATE } from '../mocks/fines-acc-state.mock';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../routing/constants/fines-acc-defendant-routing-paths.constant';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PARENT_OR_GUARDIAN_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-parent-or-guardian-tab-ref-data.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_FIXED_PENALTY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-fixed-penalty.mock';
import { OPAL_FINES_RESULT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-result-ref-data.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_CONSOLIDATED_ACCOUNTS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-consolidated-accounts.mock';
import { FINES_ACC_DEFENDANT_ACCOUNT_TABS_CACHE_MAP } from './constants/fines-acc-defendant-account-tabs-cache-map.constant';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES } from '../constants/fines-acc-restricted-account-status-codes.constant';
import { FinesAccWriteOffEntryService } from '../fines-acc-write-off/fines-acc-write-off-entry.service';
import { IOpalFinesAccountDefendantDetailsHeader } from './interfaces/fines-acc-defendant-details-header.interface';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { FinesAccSummaryHeaderComponent } from '../fines-acc-summary-header/fines-acc-summary-header.component';

describe('FinesAccDefendantDetailsComponent', () => {
  const defendantState = {
    ...MOCK_FINES_ACCOUNT_STATE,
    party_type: FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.debtor_type,
  };
  const defendantHeader = {
    ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK,
    defendant_account_id: String(defendantState.account_id),
  };
  let component: FinesAccDefendantDetailsComponent;
  let fixture: ComponentFixture<FinesAccDefendantDetailsComponent>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let routerSpy: any;
  let activatedRouteStub: Partial<ActivatedRoute>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockOpalFinesService: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockPayloadService: any;

  beforeEach(async () => {
    routerSpy = {
      navigate: vi.fn().mockName('Router.navigate'),
    };
    activatedRouteStub = {
      data: of({}),
      fragment: of('at-a-glance'),
      snapshot: {
        data: {
          defendantAccountHeadingData: structuredClone(defendantHeader),
        },
        fragment: 'at-a-glance',
        paramMap: convertToParamMap({ accountId: '123' }),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any as ActivatedRouteSnapshot, // Using 'as any' to avoid type issues
    };

    mockPayloadService = {
      transformDefendantAccountHeaderForStore: vi
        .fn()
        .mockName('FinesAccPayloadService.transformDefendantAccountHeaderForStore'),
      transformPayload: vi.fn().mockName('FinesAccPayloadService.transformPayload'),
      buildHistoryFilterPayload: vi.fn().mockName('FinesAccPayloadService.buildHistoryFilterPayload'),
    };
    mockPayloadService.transformDefendantAccountHeaderForStore.mockReturnValue(defendantState);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockPayloadService.transformPayload.mockImplementation((...args: any[]) => {
      return args[0]; // returns the first argument = payload
    });

    mockOpalFinesService = {
      getDefendantAccountHeadingData: vi.fn().mockName('OpalFines.getDefendantAccountHeadingData'),
      getDefendantAccountAtAGlance: vi.fn().mockName('OpalFines.getDefendantAccountAtAGlance'),
      getDefendantAccountImpositionsTabData: vi.fn().mockName('OpalFines.getDefendantAccountImpositionsTabData'),
      getDefendantAccountHistoryAndNotesTabData: vi
        .fn()
        .mockName('OpalFines.getDefendantAccountHistoryAndNotesTabData'),
      getDefendantAccountEnforcementStatus: vi.fn().mockName('OpalFines.getDefendantAccountEnforcementStatus'),
      getDefendantAccountPaymentTermsLatest: vi.fn().mockName('OpalFines.getDefendantAccountPaymentTermsLatest'),
      getDefendantAccountParty: vi.fn().mockName('OpalFines.getDefendantAccountParty'),
      getParentOrGuardianAccountParty: vi.fn().mockName('OpalFines.getParentOrGuardianAccountParty'),
      clearCache: vi.fn().mockName('OpalFines.clearCache'),
      getResult: vi.fn().mockName('OpalFines.getResult'),
      getDefendantAccountFixedPenalty: vi.fn().mockName('OpalFines.getDefendantAccountFixedPenalty'),
      getDefendantAccountConsolidatedAccounts: vi.fn().mockName('OpalFines.getDefendantAccountConsolidatedAccounts'),
    };
    mockOpalFinesService.getDefendantAccountHeadingData.mockReturnValue(of(defendantHeader));
    mockOpalFinesService.getDefendantAccountAtAGlance.mockReturnValue(
      of(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK),
    );
    mockOpalFinesService.getDefendantAccountParty.mockReturnValue(of(OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK));
    mockOpalFinesService.getParentOrGuardianAccountParty.mockReturnValue(
      of(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PARENT_OR_GUARDIAN_TAB_REF_DATA_MOCK),
    );
    mockOpalFinesService.getDefendantAccountFixedPenalty.mockReturnValue(
      of(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_FIXED_PENALTY_MOCK),
    );
    mockOpalFinesService.getDefendantAccountEnforcementStatus.mockReturnValue(
      of(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK),
    );
    mockOpalFinesService.getDefendantAccountPaymentTermsLatest.mockReturnValue(
      of(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK),
    );
    mockOpalFinesService.getDefendantAccountHistoryAndNotesTabData.mockReturnValue(
      of(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK),
    );
    mockOpalFinesService.getDefendantAccountImpositionsTabData.mockReturnValue(
      of(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK),
    );
    mockOpalFinesService.getDefendantAccountConsolidatedAccounts.mockReturnValue(
      of(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_CONSOLIDATED_ACCOUNTS_MOCK),
    );
    mockOpalFinesService.getResult.mockReturnValue(of(OPAL_FINES_RESULT_REF_DATA_MOCK));

    await TestBed.configureTestingModule({
      imports: [
        FinesAccDefendantDetailsComponent,
        FinesAccDefendantDetailsAtAGlanceTabComponent,
        MojSubNavigationComponent,
        MojSubNavigationItemComponent,
      ],
      providers: [
        { provide: Router, useValue: routerSpy },
        { provide: ActivatedRoute, useValue: activatedRouteStub },
        { provide: OpalFines, useValue: mockOpalFinesService },
        { provide: FinesAccPayloadService, useValue: mockPayloadService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FinesAccDefendantDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it.each([
    { flags: {}, enabled: false },
    { flags: { 'release-1c-banking-interfaces': false }, enabled: false },
    { flags: { 'release-1c-banking-interfaces': true }, enabled: true },
  ])('should expose the banking interfaces flag as $enabled for APR actions', ({ flags, enabled }) => {
    vi.spyOn(TestBed.inject(GlobalStore), 'featureFlags').mockReturnValue(flags);

    expect(component.bankingInterfacesEnabled).toBe(enabled);
  });

  it('should default to at-a-glance tab if no fragment is present', () => {
    const activatedRoute = TestBed.inject(ActivatedRoute);
    activatedRoute.snapshot.fragment = null; // Simulate no fragment
    component['getHeaderDataFromRoute']();
    expect(component.activeTab).toBe('at-a-glance');
  });

  it('should initialize accountData and activeTab from route data', () => {
    expect(component.accountData).toEqual(defendantHeader);
    expect(component.activeTab).toBe('at-a-glance');
  });

  it('should display the transferred in banner when accountData originator_type is TFO', () => {
    const bannerText = fixture.debugElement.query(By.css('#defendant-banners-transferred-in'))?.nativeElement
      ?.textContent;

    expect(component.isTransferredIn).toBe(true);
    expect(bannerText).toContain('Account transferred in');
  });

  it('should not display the transferred in banner when accountData originator_type is not TFO', () => {
    component.accountData = {
      ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK),
      originator_type: 'NEW',
    };

    expect(component.isTransferredIn).toBe(false);
  });

  it('should pass the account status code to the summary header', () => {
    const summaryHeader = fixture.debugElement.query(By.directive(FinesAccSummaryHeaderComponent));

    expect(summaryHeader.componentInstance.accountStatusCode).toBe('L');
  });

  it('should display the account status banner when the active tab is not the default tab', () => {
    fixture.destroy();

    const headingData = {
      ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK),
      account_status_reference: {
        account_status_code: 'TA',
        account_status_display_name: 'TFO Out Acknowledged (E/W)',
      },
    };

    activatedRouteStub.fragment = of('payment-terms');
    activatedRouteStub.snapshot = {
      ...activatedRouteStub.snapshot,
      data: {
        defendantAccountHeadingData: headingData,
      },
      fragment: 'payment-terms',
    } as unknown as ActivatedRouteSnapshot;

    fixture = TestBed.createComponent(FinesAccDefendantDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const banner = fixture.debugElement.query(By.css('#defendant-account-status'));
    expect(banner.nativeElement.textContent).toContain('Transferred out');
  });

  it('should allow adding parent or guardian details for a youth debtor account with no parent guardian', () => {
    component.accountData = {
      ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK),
      is_youth: true,
      debtor_type: component.debtorTypes.defendant,
      parent_guardian_party_id: null,
    };

    expect(component.canAddParentOrGuardianDetails).toBe(true);
  });

  it.each(FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES)(
    'should not allow adding parent or guardian details for restricted account status %s',
    (statusCode) => {
      component.accountData = {
        ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK),
        account_status_reference: {
          ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.account_status_reference),
          account_status_code: statusCode,
        },
        is_youth: true,
        debtor_type: component.debtorTypes.defendant,
        parent_guardian_party_id: null,
      };

      expect(component.canAddParentOrGuardianDetails).toBe(false);
    },
  );

  it('should not allow adding parent or guardian details when a parent guardian already exists', () => {
    component.accountData = {
      ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK),
      is_youth: true,
      debtor_type: component.debtorTypes.defendant,
      parent_guardian_party_id: '123',
    };

    expect(component.canAddParentOrGuardianDetails).toBe(false);
  });

  it('should not allow adding parent or guardian details for non-youth accounts', () => {
    component.accountData = {
      ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK),
      is_youth: false,
      debtor_type: component.debtorTypes.defendant,
      parent_guardian_party_id: null,
    };

    expect(component.canAddParentOrGuardianDetails).toBe(false);
  });

  it('should not allow adding parent or guardian details when the parent guardian is the debtor', () => {
    component.accountData = {
      ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK),
      is_youth: true,
      debtor_type: component.debtorTypes.parentGuardian,
      parent_guardian_party_id: null,
    };

    expect(component.canAddParentOrGuardianDetails).toBe(false);
  });

  it('should show parent or guardian details when the parent guardian is the debtor', () => {
    component.accountData = {
      ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK),
      debtor_type: component.debtorTypes.parentGuardian,
      parent_guardian_party_id: null,
    };

    expect(component.hasParentOrGuardianDetails).toBe(true);
  });

  it('should show parent or guardian details when a parent guardian party exists', () => {
    component.accountData = {
      ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK),
      debtor_type: component.debtorTypes.defendant,
      parent_guardian_party_id: '123',
    };

    expect(component.hasParentOrGuardianDetails).toBe(true);
  });

  it('should not show parent or guardian details when no parent guardian exists', () => {
    component.accountData = {
      ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK),
      debtor_type: component.debtorTypes.defendant,
      parent_guardian_party_id: null,
    };

    expect(component.hasParentOrGuardianDetails).toBe(false);
  });

  it('should show consolidated accounts when the account has consolidated accounts', () => {
    component.accountData = {
      ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK),
      has_consolidated_accounts: true,
    };

    expect(component.hasConsolidatedAccounts()).toBe(true);
  });

  it('should hide consolidated accounts when the account has no consolidated accounts', () => {
    component.accountData = {
      ...structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK),
      has_consolidated_accounts: false,
    };

    expect(component.hasConsolidatedAccounts()).toBe(false);
  });

  it('should handle tab switch', () => {
    component.handleTabSwitch('details');
    expect(component.activeTab).toBe('details');
  });

  it('should call router.navigate when navigateToAddAccountNotePage is called', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component['permissionsService'], 'hasBusinessUnitPermissionAccess').mockReturnValue(true);
    component.navigateToAddAccountNotePage();
    expect(routerSpy.navigate).toHaveBeenCalledWith([`../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.note}/add`], {
      relativeTo: component['activatedRoute'],
    });
  });

  it('should fetch the defendant tab data when fragment is changed to defendant', () => {
    component['refreshFragment$'].next('defendant');
    // Subscribe to trigger the pipe execution
    component.tabDefendant$.subscribe();
    expect(mockOpalFinesService.getDefendantAccountParty).toHaveBeenCalled();
    expect(mockPayloadService.transformPayload).toHaveBeenCalled();
  });

  it('should fetch the parent or guardian tab data when fragment is changed to parent-or-guardian', () => {
    component['refreshFragment$'].next('parent-or-guardian');
    // Subscribe to trigger the pipe execution
    component.tabParentOrGuardian$.subscribe();
    expect(mockOpalFinesService.getParentOrGuardianAccountParty).toHaveBeenCalled();
    expect(mockPayloadService.transformPayload).toHaveBeenCalled();
  });

  it('should fetch the fixed penalty tab data when fragment is changed to fixed-penalty', () => {
    component['refreshFragment$'].next('fixed-penalty');
    // Subscribe to trigger the pipe execution
    component.tabFixedPenalty$.subscribe();
    expect(mockOpalFinesService.getDefendantAccountFixedPenalty).toHaveBeenCalled();
    expect(mockPayloadService.transformPayload).toHaveBeenCalled();
  });

  it('loads the last enforcement result prompts with the enforcement tab', () => {
    TestBed.inject(GlobalStore).setFeatureFlags({ 'release-1b-1-1': true });
    mockOpalFinesService.getResult.mockReturnValue(
      of({
        ...OPAL_FINES_RESULT_REF_DATA_MOCK,
        result_parameters: '[{"name":"daysindefault","prompt":"Days in default"}]',
      }),
    );
    component['refreshFragment$'].next('enforcement');
    // Subscribe to trigger the pipe execution
    component.tabEnforcement$.subscribe();
    expect(mockOpalFinesService.getDefendantAccountEnforcementStatus).toHaveBeenCalled();
    expect(mockOpalFinesService.getResult).toHaveBeenCalledWith(
      OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK.last_enforcement_action!.enforcement_action
        .result_id,
    );
    expect(component.enforcementParameterLabels.get('daysindefault')).toBe('Days in default');
    expect(mockPayloadService.transformPayload).toHaveBeenCalled();
  });

  it('keeps enforcement status available when loading the optional result prompts fails', () => {
    TestBed.inject(GlobalStore).setFeatureFlags({ 'release-1b-1-1': true });
    mockOpalFinesService.getResult.mockReturnValue(throwError(() => new Error('Result unavailable')));
    const onStatus = vi.fn();

    component['refreshFragment$'].next('enforcement');
    component.tabEnforcement$.subscribe(onStatus);

    expect(onStatus).toHaveBeenCalledWith(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
  });

  it.each([false, undefined])('emits enforcement status without a prompt lookup when the flag is %s', (enabled) => {
    TestBed.inject(GlobalStore).setFeatureFlags(enabled === undefined ? {} : { 'release-1b-1-1': enabled });
    component.enforcementParameterLabels = new Map([['daysindefault', 'Stale prompt']]);
    mockOpalFinesService.getResult.mockReturnValue(NEVER);
    const onStatus = vi.fn();

    component['refreshFragment$'].next('enforcement');
    const subscription = component.tabEnforcement$.subscribe(onStatus);

    expect(onStatus).toHaveBeenCalledWith(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
    expect(mockOpalFinesService.getResult).not.toHaveBeenCalled();
    expect(component.enforcementParameterLabels.size).toBe(0);
    subscription.unsubscribe();
  });

  it('should fetch the payment terms tab data when fragment is changed to payment-terms', () => {
    component['refreshFragment$'].next('payment-terms');
    component.tabPaymentTerms$.subscribe();
    expect(mockOpalFinesService.getDefendantAccountPaymentTermsLatest).toHaveBeenCalled();
    expect(mockOpalFinesService.getResult).toHaveBeenCalled();
  });

  it('should not fetch the enforcement result when payment terms has no last enforcement', () => {
    mockOpalFinesService.getResult.mockClear();
    mockOpalFinesService.getDefendantAccountPaymentTermsLatest.mockReturnValue(
      of({
        ...structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK),
        last_enforcement: null,
      }),
    );

    component['refreshFragment$'].next('payment-terms');
    component.tabPaymentTerms$.subscribe();

    expect(mockOpalFinesService.getDefendantAccountPaymentTermsLatest).toHaveBeenCalled();
    expect(mockOpalFinesService.getResult).not.toHaveBeenCalled();
    expect(component.lastEnforcement).toBeNull();
  });

  it('should fetch the history and notes tab data when fragment is changed to history-and-notes', () => {
    component['refreshFragment$'].next('history-and-notes');
    component.tabHistoryAndNotes$.subscribe();
    expect(mockOpalFinesService.getDefendantAccountHistoryAndNotesTabData).toHaveBeenCalledWith(
      MOCK_FINES_ACCOUNT_STATE.account_id,
    );
    expect(mockPayloadService.transformPayload).toHaveBeenCalled();
  });

  it('should fetch the impositions tab data when fragment is changed to impositions', () => {
    component['refreshFragment$'].next('impositions');
    expect(mockOpalFinesService.getDefendantAccountImpositionsTabData).toHaveBeenCalledWith(
      MOCK_FINES_ACCOUNT_STATE.account_id,
    );
  });

  it('should fetch the consolidated accounts tab data when fragment is changed to consolidated-accounts', () => {
    component['refreshFragment$'].next('consolidated-accounts');
    component.tabConsolidatedAccounts$.subscribe();

    expect(mockOpalFinesService.getDefendantAccountConsolidatedAccounts).toHaveBeenCalledWith(
      MOCK_FINES_ACCOUNT_STATE.account_id,
    );
    expect(mockPayloadService.transformPayload).toHaveBeenCalled();
  });

  it('should map the consolidated accounts tab to its service cache key', () => {
    expect(FINES_ACC_DEFENDANT_ACCOUNT_TABS_CACHE_MAP['consolidated-accounts']).toBe(
      'defendantAccountConsolidatedAccountsCache$',
    );
  });

  it('should refresh the data for the header and current tab when refreshPage is called', () => {
    component.accountStore.setAccountState(defendantState);
    component.refreshPage();
    expect(mockOpalFinesService.getDefendantAccountHeadingData).toHaveBeenCalledWith(Number(defendantState.account_id));
  });

  it.each([true, false, undefined])('seeds eligibility from the resolved flag %s', (allow_writeoffs) => {
    const heading = { ...defendantHeader, allow_writeoffs };
    activatedRouteStub.snapshot!.data['defendantAccountHeadingData'] = heading;

    component['getHeaderDataFromRoute']();

    expect(component.accountStore.writeOffHeading()).toEqual({
      accountId: component.accountId,
      allowWriteOffs: allow_writeoffs === true,
      statusCode: heading.account_status_reference.account_status_code,
      accountBalance: heading.payment_state_summary.account_balance,
      businessUnitId: Number(heading.business_unit_summary.business_unit_id),
    });
    expect(mockOpalFinesService.getDefendantAccountHeadingData).not.toHaveBeenCalled();
  });

  it('ignores superseded eligibility', () => {
    const superseded = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    const active = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    const previousAccount = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    mockOpalFinesService.getDefendantAccountHeadingData
      .mockReturnValueOnce(superseded)
      .mockReturnValueOnce(active)
      .mockReturnValueOnce(previousAccount);
    const heading = { ...defendantHeader, allow_writeoffs: true, version: '"7"' };

    component.refreshPage();
    expect(component.accountStore.writeOffHeading()).toBeNull();
    component.refreshPage();
    active.next(heading);
    active.complete();
    superseded.next({ ...heading, allow_writeoffs: false, version: '"6"' });
    superseded.complete();

    expect(component.accountStore.writeOffHeading()?.allowWriteOffs).toBe(true);
    expect(component.accountData.version).toBe('"7"');

    component.refreshPage();
    expect(component.accountStore.writeOffHeading()).toBeNull();
    const otherAccountId = component.accountId + 1;
    component.accountStore.setAccountState({ ...defendantState, account_id: otherAccountId });
    const otherHeading = {
      accountId: otherAccountId,
      allowWriteOffs: false,
      statusCode: 'L',
      accountBalance: -15,
      businessUnitId: 77,
    };
    component.accountStore.setWriteOffHeading(otherHeading);
    previousAccount.next(heading);
    previousAccount.complete();

    expect(component.accountStore.account_id()).toBe(otherAccountId);
    expect(component.accountStore.writeOffHeading()).toEqual(otherHeading);
  });

  it('keeps a pending Details refresh effective when route entry is checked', () => {
    const pendingHeader = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    mockOpalFinesService.getDefendantAccountHeadingData.mockReturnValueOnce(pendingHeader);
    mockOpalFinesService.getDefendantAccountAtAGlance.mockClear();
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
    mockPayloadService.transformDefendantAccountHeaderForStore.mockReturnValue({
      ...defendantState,
      base_version: '"7"',
    });
    const onDecision = vi.fn();

    component.refreshPage();
    TestBed.inject(FinesAccWriteOffEntryService)
      .getDecisionForRoute(component.accountId, FINES_PERMISSIONS['search-and-view-accounts'])
      .subscribe(onDecision);

    expect(onDecision).toHaveBeenCalledExactlyOnceWith('unavailable');
    expect(mockOpalFinesService.getDefendantAccountHeadingData).toHaveBeenCalledExactlyOnceWith(component.accountId);
    expect(component.accountStore.writeOffHeading()).toBeNull();
    expect(mockOpalFinesService.getDefendantAccountAtAGlance).not.toHaveBeenCalled();

    const refreshedHeader = { ...defendantHeader, allow_writeoffs: true, version: '"7"' };
    pendingHeader.next(refreshedHeader);
    pendingHeader.complete();

    expect(component.accountData).toEqual(refreshedHeader);
    expect(component.accountStore.base_version()).toBe('"7"');
    expect(component.accountStore.writeOffHeading()?.allowWriteOffs).toBe(true);
    expect(mockOpalFinesService.getDefendantAccountAtAGlance).toHaveBeenCalledExactlyOnceWith(component.accountId);
  });

  it('ignores a route fallback superseded by a Details refresh', () => {
    const routeHeader = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    const refreshedHeader = { ...defendantHeader, allow_writeoffs: true, version: '"7"' };
    mockOpalFinesService.getDefendantAccountHeadingData
      .mockReturnValueOnce(routeHeader)
      .mockReturnValueOnce(of(refreshedHeader));
    component.accountStore.setWriteOffHeading(null);
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
    const onDecision = vi.fn();

    TestBed.inject(FinesAccWriteOffEntryService)
      .getDecisionForRoute(component.accountId, FINES_PERMISSIONS['search-and-view-accounts'])
      .subscribe(onDecision);
    component.refreshPage();
    routeHeader.next({ ...refreshedHeader, allow_writeoffs: false, version: '"6"' });
    routeHeader.complete();

    expect(onDecision).toHaveBeenCalledExactlyOnceWith('unavailable');
    expect(component.accountData).toEqual(refreshedHeader);
    expect(component.accountStore.writeOffHeading()?.allowWriteOffs).toBe(true);
  });

  it('should navigate to access-denied if user lacks permission for the add account note page', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component['permissionsService'], 'hasBusinessUnitPermissionAccess').mockReturnValue(false);
    component.navigateToAddAccountNotePage();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/access-denied'], {
      relativeTo: component['activatedRoute'],
    });
  });

  describe('should get the relevant denied type from getRequestPaymentCardDeniedType', () => {
    it('for an enforcement with prevent_payment_card should return "enforcement"', () => {
      component.lastEnforcement = structuredClone(OPAL_FINES_RESULT_REF_DATA_MOCK);
      component.lastEnforcement.prevent_payment_card = true;
      const deniedType = component['getRequestPaymentCardDeniedType']();
      expect(deniedType).toBe('enforcement');
    });

    it('for a lack of permission with a BU should return "permission"', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.spyOn<any, any>(component['permissionsService'], 'hasBusinessUnitPermissionAccess').mockReturnValue(false);
      const deniedType = component['getRequestPaymentCardDeniedType']();
      expect(deniedType).toBe('permission');
    });
  });

  describe('should get the relevant denied type from getAmendPaymentTermsDeniedType', () => {
    it.each([0, 100])('for a non-negative balance (%s) should return "balance"', (accountBalance) => {
      component.lastEnforcement = structuredClone(OPAL_FINES_RESULT_REF_DATA_MOCK);
      component.lastEnforcement.extend_ttp_disallow = false;
      vi.spyOn(component, 'hasBusinessUnitPermissionKey').mockReturnValue(true);
      component.accountData.payment_state_summary.account_balance = accountBalance;
      const deniedType = component['getAmendPaymentTermsDeniedType']();
      expect(deniedType).toBe('balance');
    });

    it('for a restricted account with a negative balance should return "account-status"', () => {
      component.accountData.account_status_reference.account_status_code = FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES[0];
      component.accountData.payment_state_summary.account_balance = -100;
      component.lastEnforcement = structuredClone(OPAL_FINES_RESULT_REF_DATA_MOCK);
      component.lastEnforcement.extend_ttp_disallow = false;
      vi.spyOn(component, 'hasBusinessUnitPermissionKey').mockReturnValue(true);

      expect(component.getAmendPaymentTermsDeniedType()).toBe('account-status');
    });

    it('for an enforcement with extend_ttp_disallow should return "enforcement"', () => {
      component.lastEnforcement = structuredClone(OPAL_FINES_RESULT_REF_DATA_MOCK);
      component.lastEnforcement.extend_ttp_disallow = true;
      const deniedType = component['getAmendPaymentTermsDeniedType']();
      expect(deniedType).toBe('enforcement');
    });

    it('for a lack of permission with a BU should return "permission"', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.spyOn<any, any>(component['permissionsService'], 'hasBusinessUnitPermissionAccess').mockReturnValue(false);
      const deniedType = component['getAmendPaymentTermsDeniedType']();
      expect(deniedType).toBe('permission');
    });
  });

  describe('should get the correct response from accountAllowsPaymentTermsActions', () => {
    it('when the account status is unrestricted and the account has an outstanding negative balance', () => {
      component.accountData.account_status_reference.account_status_code = 'L';
      component.accountData.payment_state_summary.account_balance = -500.58;

      expect(component.accountAllowsPaymentTermsActions).toBe(true);
    });

    it('when the account balance is positive', () => {
      component.accountData.account_status_reference.account_status_code = 'L';
      component.accountData.payment_state_summary.account_balance = 500.58;

      expect(component.accountAllowsPaymentTermsActions).toBe(false);
    });

    it.each(FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES)(
      'when the account status is restricted account status %s',
      (statusCode) => {
        component.accountData.account_status_reference.account_status_code = statusCode;
        component.accountData.payment_state_summary.account_balance = -500.58;

        expect(component.accountAllowsPaymentTermsActions).toBe(false);
      },
    );

    it('when the account balance is zero', () => {
      component.accountData.account_status_reference.account_status_code = 'L';
      component.accountData.payment_state_summary.account_balance = 0;

      expect(component.accountAllowsPaymentTermsActions).toBe(false);
    });
  });

  describe('should get the correct response from canAmendPaymentTerms', () => {
    it.each([
      {
        description:
          'when the user has amend-payment-terms permission, no disallowing enforcement, a valid status and outstanding negative balance',
        extendTtpDisallow: false,
        accountStatusCode: 'L',
        accountBalance: -100,
        hasPermission: true,
        expectedCanAmend: true,
      },
      {
        description: 'when the account balance is positive',
        extendTtpDisallow: false,
        accountStatusCode: 'L',
        accountBalance: 100,
        hasPermission: true,
        expectedCanAmend: false,
      },
      {
        description: 'when the last enforcement disallows extending TTP',
        extendTtpDisallow: true,
        accountStatusCode: 'L',
        accountBalance: -100,
        hasPermission: true,
        expectedCanAmend: false,
      },
      ...['CS', 'WO', 'TO', 'TS', 'TA'].map((accountStatusCode) => ({
        description: `when account status is ${accountStatusCode}`,
        extendTtpDisallow: false,
        accountStatusCode,
        accountBalance: -100,
        hasPermission: true,
        expectedCanAmend: false,
      })),
      {
        description: 'when the user does not have amend-payment-terms permission',
        extendTtpDisallow: false,
        accountStatusCode: 'L',
        accountBalance: -100,
        hasPermission: false,
        expectedCanAmend: false,
      },
      {
        description: 'when the account balance is 0',
        extendTtpDisallow: false,
        accountStatusCode: 'L',
        accountBalance: 0,
        hasPermission: true,
        expectedCanAmend: false,
      },
    ])(
      'should return $expectedCanAmend $description',
      ({ extendTtpDisallow, accountStatusCode, accountBalance, hasPermission, expectedCanAmend }) => {
        component.lastEnforcement = structuredClone(OPAL_FINES_RESULT_REF_DATA_MOCK);
        component.lastEnforcement.extend_ttp_disallow = extendTtpDisallow;
        component.accountData.account_status_reference.account_status_code = accountStatusCode;
        component.accountData.payment_state_summary.account_balance = accountBalance;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        vi.spyOn<any, any>(component['permissionsService'], 'hasBusinessUnitPermissionAccess').mockReturnValue(
          hasPermission,
        );

        const canAmend = component.canAmendPaymentTerms();

        expect(canAmend).toBe(expectedCanAmend);
      },
    );

    it.each(FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES)(
      'when the user has permission and the account status is restricted account status %s',
      (statusCode) => {
        component.accountData.account_status_reference.account_status_code = statusCode;
        component.accountData.payment_state_summary.account_balance = -500.58;
        component.lastEnforcement = structuredClone(OPAL_FINES_RESULT_REF_DATA_MOCK);
        component.lastEnforcement.prevent_payment_card = false;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        vi.spyOn<any, any>(component['permissionsService'], 'hasBusinessUnitPermissionAccess').mockReturnValue(true);

        const canRequest = component['canRequestPaymentCard']();

        expect(canRequest).toBe(false);
      },
    );

    it.each([0, 100])('when the user has permission and the account balance is non-negative (%s)', (accountBalance) => {
      component.accountData.account_status_reference.account_status_code = 'L';
      component.accountData.payment_state_summary.account_balance = accountBalance;
      component.lastEnforcement = structuredClone(OPAL_FINES_RESULT_REF_DATA_MOCK);
      component.lastEnforcement.prevent_payment_card = false;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.spyOn<any, any>(component['permissionsService'], 'hasBusinessUnitPermissionAccess').mockReturnValue(true);

      const canRequest = component['canRequestPaymentCard']();

      expect(canRequest).toBe(false);
    });
  });

  describe('should get the correct response from canRequestPaymentCard', () => {
    it.each([
      {
        description:
          'when the user has amend-payment-terms permission and the prevent_payment_card flag is set to false',
        hasPermission: true,
        preventPaymentCard: false,
        expectedCanRequest: true,
      },
      {
        description:
          'when the user has amend-payment-terms permission and the prevent_payment_card flag is set to true',
        hasPermission: true,
        preventPaymentCard: true,
        expectedCanRequest: false,
      },
      {
        description:
          'when the user does not have amend-payment-terms permission and the prevent_payment_card flag is set to true',
        hasPermission: false,
        preventPaymentCard: true,
        expectedCanRequest: false,
      },
      {
        description:
          'when the user does not have amend-payment-terms permission and the prevent_payment_card flag is set to false',
        hasPermission: false,
        preventPaymentCard: false,
        expectedCanRequest: false,
      },
    ])(
      'should return $expectedCanRequest $description',
      ({ hasPermission, preventPaymentCard, expectedCanRequest }) => {
        component.accountData.account_status_reference.account_status_code = 'L';
        component.accountData.payment_state_summary.account_balance = -500.58;
        component.lastEnforcement = structuredClone(OPAL_FINES_RESULT_REF_DATA_MOCK);
        component.lastEnforcement.prevent_payment_card = preventPaymentCard;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        vi.spyOn<any, any>(component['permissionsService'], 'hasBusinessUnitPermissionAccess').mockReturnValue(
          hasPermission,
        );

        const canRequest = component['canRequestPaymentCard']();

        expect(canRequest).toBe(expectedCanRequest);
      },
    );
  });
});
