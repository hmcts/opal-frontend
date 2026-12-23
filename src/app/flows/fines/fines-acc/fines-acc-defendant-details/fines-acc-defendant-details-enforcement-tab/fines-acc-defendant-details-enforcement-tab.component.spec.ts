import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FinesAccDefendantDetailsEnforcementTab } from './fines-acc-defendant-details-enforcement-tab.component';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-enforcement-tab-ref-data.mock';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FINES_ACC_ENF_ACTION_DENIED_TYPES } from '../../fines-acc-enf-action-denied/constants/fines-acc-enf-action-denied-types.constant';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../../routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_ENF_ACTION_ROUTING_PATHS } from '../../fines-acc-enf-action-select/constants/fines-acc-enf-action-select-routing-paths.constant';
import { FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS } from '../../fines-acc-enf-override-add-change/constants/fines-acc-enf-override-add-change-routing-paths.constant';
import { FINES_ACC_ENF_COURT_CHANGE_ROUTING_PATHS } from '../../fines-acc-enf-court-change/constants/fines-acc-enf-court-change-routing-paths.constant';

describe('FinesAccDefendantDetailsEnforcementTab', () => {
  let component: FinesAccDefendantDetailsEnforcementTab;
  let fixture: ComponentFixture<FinesAccDefendantDetailsEnforcementTab>;
  const restrictedAccountStatusCodes = ['CS', 'WO', 'TA', 'TS', 'TO'];

  const actionLinks = (): HTMLAnchorElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('div.govuk-grid-column-one-third p > a.govuk-link'));

  const actionLinkTexts = (): string[] => actionLinks().map((link) => link.textContent?.trim() ?? '');

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FinesAccDefendantDetailsEnforcementTab],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(FinesAccDefendantDetailsEnforcementTab);
    component = fixture.componentInstance;
    component.tabData = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
    component.accountStatusCode = 'L';
    component.accountBalance = 500.58;
  });

  it.each([true, false, undefined])(
    'renders Details labels with release-1b-1-1 set to %s and retains unmatched responses',
    (enabled) => {
      TestBed.inject(GlobalStore).setFeatureFlags(enabled === undefined ? {} : { 'release-1b-1-1': enabled });
      const preview = TestBed.createComponent(FinesAccDefendantDetailsEnforcementTab);
      const data = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
      data.last_enforcement_action!.result_responses = [
        { parameter_name: 'daysindefault', response: '14' },
        { parameter_name: 'reason', response: 'Order made by the court' },
        { parameter_name: 'unknown', response: 'Retained value' },
      ];
      preview.componentRef.setInput('tabData', data);
      preview.componentRef.setInput('accountStatusCode', 'L');
      preview.componentRef.setInput('accountBalance', 500);
      preview.componentRef.setInput(
        'parameterLabels',
        new Map([
          ['daysindefault', 'Days in default'],
          ['reason', 'Reason'],
        ]),
      );
      preview.detectChanges();
      const summary = preview.nativeElement.querySelector('[summaryListId="lastEnforcementActionDetails"]');
      const details = preview.nativeElement.querySelector('opal-lib-govuk-details');
      expect(summary.textContent).toContain('Days in default');
      expect(summary.textContent).toContain('14 days');
      expect(details.textContent).toContain(enabled ? 'Days in default' : 'Daysindefault');
      if (!enabled) expect(details.textContent).not.toContain('Days in default');
      expect(details.textContent).toContain('14 days');
      expect(details.textContent).toContain('Reason');
      expect(details.textContent).toContain('Order made by the court');
      expect(details.textContent).toContain('Unknown');
      expect(details.textContent).toContain('Retained value');
    },
  );

  it.each([true, false, undefined])('displays meaningful Welsh labels when the flag is %s', (enabled) => {
    TestBed.inject(GlobalStore).setFeatureFlags(enabled === undefined ? {} : { 'release-1b-1-1': enabled });
    component.tabData.last_enforcement_action!.result_responses = [
      { parameter_name: 'cy_reserveterms', response: 'Talu' },
      { parameter_name: 'reason_cy', response: 'Rheswm' },
      { parameter_name: 'cy_custom_param', response: 'Manylyn' },
    ];
    component.parameterLabels = new Map([
      ['cy_reserveterms', 'Reserve terms - Welsh version'],
      ['reason', 'Reason for action'],
    ]);

    fixture.detectChanges();

    const details = fixture.nativeElement.querySelector('opal-lib-govuk-details');
    expect(details.textContent).toContain('Reserve terms - Welsh version');
    expect(details.textContent).toContain('Talu');
    expect(details.textContent).toContain('Reason for action - Welsh version');
    expect(details.textContent).toContain('Rheswm');
    expect(details.textContent).toContain('Custom Param - Welsh version');
    expect(details.textContent).toContain('Manylyn');
  });

  describe.each([true, false, undefined])('response formatting with release-1b-1-1=%s', (enabled) => {
    it.each([
      { hearingName: 'hearingdate', daysName: 'daysindefault' },
      { hearingName: 'hearing_date', daysName: 'days_in_default' },
    ])('formats $hearingName and $daysName in the summary and Details', ({ hearingName, daysName }) => {
      TestBed.inject(GlobalStore).setFeatureFlags(enabled === undefined ? {} : { 'release-1b-1-1': enabled });
      const preview = TestBed.createComponent(FinesAccDefendantDetailsEnforcementTab);
      const data = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
      data.last_enforcement_action!.result_responses = [
        { parameter_name: hearingName, response: '2026-10-07' },
        { parameter_name: daysName, response: '1' },
      ];
      preview.componentRef.setInput('tabData', data);
      preview.componentRef.setInput('accountStatusCode', 'L');
      preview.componentRef.setInput('accountBalance', 500);
      preview.componentRef.setInput(
        'parameterLabels',
        new Map([
          ['hearingdate', 'Hearing date'],
          ['daysindefault', 'Days in default'],
        ]),
      );
      preview.detectChanges();

      const summary = preview.nativeElement.querySelector('[summaryListId="lastEnforcementActionDetails"]');
      const details = preview.nativeElement.querySelector('opal-lib-govuk-details');
      expect(summary.textContent).toContain('Hearing date');
      expect(summary.textContent).toContain('Days in default');
      for (const panel of [summary, details]) {
        expect(panel.textContent).toContain('07 October 2026');
        expect(panel.textContent).toContain('1 day');
        expect(panel.textContent).not.toContain('1 days');
        expect(panel.textContent).not.toContain('2026-10-07');
      }
      if (hearingName === 'hearing_date') {
        expect(details.textContent).toContain('Hearing_date');
        expect(details.textContent).toContain('Days_in_default');
      } else {
        expect(details.textContent).toContain(enabled ? 'Hearing date' : 'Hearingdate');
        expect(details.textContent).toContain(enabled ? 'Days in default' : 'Daysindefault');
      }
    });
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('renders hearingdate as a formatted Hearing date row', () => {
    component.tabData.last_enforcement_action!.result_responses = [
      { parameter_name: 'hearingdate', response: '2026-10-20' },
    ];

    fixture.detectChanges();

    const row = fixture.nativeElement.querySelector('[summaryListRowId="hearing_date"]') as HTMLElement;
    expect(row).not.toBeNull();
    expect(row.querySelector('.govuk-summary-list__key')?.textContent?.trim()).toBe('Hearing date');
    expect(row.querySelector('.govuk-summary-list__value')?.textContent?.trim()).toBe('20 October 2026');
  });

  it('omits the Hearing date row when hearingdate is empty', () => {
    component.tabData.last_enforcement_action!.result_responses = [{ parameter_name: 'hearingdate', response: '' }];

    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[summaryListRowId="hearing_date"]')).toBeNull();
  });

  it('should enforce action link template semantics', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const templateConsts = ((FinesAccDefendantDetailsEnforcementTab as any).ɵcmp?.consts ?? []).filter(
      (entry: unknown) => Array.isArray(entry),
    ) as unknown[][];
    const templateFunction =
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ((FinesAccDefendantDetailsEnforcementTab as any).ɵcmp?.template?.toString() as string | undefined) ?? '';
    const actionLinkConsts = templateConsts.filter(
      (entry) => entry.includes('govuk-link') && entry.includes('govuk-link--no-visited-state'),
    );

    expect(actionLinkConsts.length).toBeGreaterThan(0);
    actionLinkConsts.forEach((entry) => {
      expect(entry).not.toContain('tabindex');
    });
    expect(templateFunction).not.toContain('handleAddEnforcementAction');
    expect(templateFunction).not.toContain('keydown.enter');
    expect(templateFunction).not.toContain('keyup.enter');
  });

  it('should render action links with no visited state and no tabindex', () => {
    const tabData = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
    tabData.enforcement_override = null;

    fixture.componentRef.setInput('tabData', tabData);
    fixture.componentRef.setInput('hasAccountMaintenancePermission', true);
    fixture.componentRef.setInput('hasEnterEnforcementPermission', true);
    fixture.detectChanges();

    const actionLinks = Array.from(
      fixture.nativeElement.querySelectorAll('div.govuk-grid-column-one-third p > a.govuk-link'),
    ) as HTMLAnchorElement[];

    expect(actionLinks).toHaveLength(3);
    expect(actionLinks.map((link) => link.textContent?.trim())).toEqual([
      'Add enforcement action',
      'Add enforcement override',
      'Request an HMRC check',
    ]);

    actionLinks.forEach((link) => {
      expect(link.classList.contains('govuk-link--no-visited-state')).toBe(true);
      expect(link.getAttribute('tabindex')).toBeNull();
    });
  });

  it('should route add enforcement action to select when permitted', () => {
    component.hasEnterEnforcementPermission = true;

    expect(component.addEnforcementActionRoute).toBe(
      `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.select}`,
    );
  });

  it('should route add enforcement action to permission denied when enter enforcement permission is missing', () => {
    expect(component.addEnforcementActionRoute).toBe(
      `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.denied}/${FINES_ACC_ENF_ACTION_DENIED_TYPES.permission}`,
    );
  });

  it('should route add enforcement action to enforcement-hold denied when last enforcement is NOENF', () => {
    component.hasEnterEnforcementPermission = true;
    component.tabData.last_enforcement_action = {
      ...structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK.last_enforcement_action)!,
      enforcement_action: {
        result_id: 'NOENF',
        result_title: 'No enforcement',
      },
    };

    expect(component.addEnforcementActionRoute).toBe(
      `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.denied}/${FINES_ACC_ENF_ACTION_DENIED_TYPES.enforcementHold}`,
    );
  });

  it('should route add enforcement action to no-next-actions denied when no next permitted actions exist', () => {
    component.hasEnterEnforcementPermission = true;
    component.tabData.next_enforcement_action_data = null;

    expect(component.addEnforcementActionRoute).toBe(
      `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.denied}/${FINES_ACC_ENF_ACTION_DENIED_TYPES.noNextActions}`,
    );
  });

  it('should permit add enforcement action when all next actions are permitted', () => {
    component.hasEnterEnforcementPermission = true;
    component.tabData.next_enforcement_action_data = 'all';

    expect(component.addEnforcementActionRoute).toBe(
      `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.select}`,
    );
  });

  it('should permit add enforcement action when there is no last enforcement action', () => {
    component.hasEnterEnforcementPermission = true;
    component.tabData.last_enforcement_action = null;
    component.tabData.next_enforcement_action_data = null;

    expect(component.addEnforcementActionRoute).toBe(
      `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.select}`,
    );
  });

  it.each(restrictedAccountStatusCodes)(
    'should not render add enforcement action when account status is restricted: %s',
    (accountStatusCode) => {
      fixture.componentRef.setInput('hasEnterEnforcementPermission', true);
      fixture.componentRef.setInput('accountStatusCode', accountStatusCode);
      fixture.detectChanges();

      expect(actionLinkTexts()).not.toContain('Add enforcement action');
    },
  );

  it('should not render add enforcement action when the account balance is zero', () => {
    fixture.componentRef.setInput('hasEnterEnforcementPermission', true);
    fixture.componentRef.setInput('accountBalance', 0);
    fixture.detectChanges();

    expect(actionLinkTexts()).not.toContain('Add enforcement action');
  });

  it.each(['CS', 'WO', 'TA', 'TO'])(
    'should not render request HMRC check when account status is restricted: %s',
    (accountStatusCode) => {
      fixture.componentRef.setInput('hasEnterEnforcementPermission', true);
      fixture.componentRef.setInput('accountStatusCode', accountStatusCode);
      fixture.detectChanges();

      expect(actionLinkTexts()).not.toContain('Request an HMRC check');
    },
  );

  it('should render request HMRC check when account status is TFO Out S/NI', () => {
    fixture.componentRef.setInput('hasEnterEnforcementPermission', true);
    fixture.componentRef.setInput('accountStatusCode', 'TS');
    fixture.detectChanges();

    expect(actionLinkTexts()).toContain('Request an HMRC check');
  });

  it('should not render request HMRC check when the account balance is zero', () => {
    fixture.componentRef.setInput('hasEnterEnforcementPermission', true);
    fixture.componentRef.setInput('accountBalance', 0);
    fixture.detectChanges();

    expect(actionLinkTexts()).not.toContain('Request an HMRC check');
  });

  it('should return the add enforcement override route', () => {
    expect(component.addEnforcementOverrideLink()).toBe(
      `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.children.add}`,
    );
  });

  it.each(restrictedAccountStatusCodes)(
    'should not render add enforcement override when account status is restricted: %s',
    (accountStatusCode) => {
      const tabData = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
      tabData.enforcement_override = null;

      fixture.componentRef.setInput('tabData', tabData);
      fixture.componentRef.setInput('hasAccountMaintenancePermission', true);
      fixture.componentRef.setInput('accountStatusCode', accountStatusCode);
      fixture.detectChanges();

      expect(actionLinkTexts()).not.toContain('Add enforcement override');
    },
  );

  it.each(restrictedAccountStatusCodes)(
    'should not render account maintenance summary actions when account status is restricted: %s',
    (accountStatusCode) => {
      fixture.componentRef.setInput('hasAccountMaintenancePermission', true);
      fixture.componentRef.setInput('accountStatusCode', accountStatusCode);
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('#enforcementOverviewDetailsCollection_order_statusActions a'),
      ).toBeNull();
      expect(fixture.nativeElement.querySelector('#enforcementOverviewDetailsEnforcement_courtActions a')).toBeNull();
      expect(
        fixture.nativeElement.querySelector('#enforcementOverrideDetailsEnforcement_overrideActions a'),
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelector('#enforcement-override-summary-card-list .govuk-summary-card__action a'),
      ).toBeNull();
    },
  );

  it.each(restrictedAccountStatusCodes)(
    'should not render remove NOENF when account status is restricted: %s',
    (accountStatusCode) => {
      const tabData = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
      tabData.last_enforcement_action!.enforcement_action.result_id = 'NOENF';

      fixture.componentRef.setInput('tabData', tabData);
      fixture.componentRef.setInput('hasEnterEnforcementPermission', true);
      fixture.componentRef.setInput('accountStatusCode', accountStatusCode);
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('#lastEnforcementActionDetailsEnforcement_actionActions a'),
      ).toBeNull();
    },
  );

  it('should navigate to the change enforcement override route', () => {
    const router = TestBed.inject(Router);
    const routerNavigateSpy = vi.spyOn(router, 'navigate');

    component.handleChangeEnforcementOverride();

    expect(routerNavigateSpy).toHaveBeenCalledWith(
      [
        `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.children.change}`,
      ],
      {
        relativeTo: component['activatedRoute'],
      },
    );
  });

  it('should navigate to the change enforcement court route', () => {
    const router = TestBed.inject(Router);
    const routerNavigateSpy = vi.spyOn(router, 'navigate');

    component.handleChangeEnforcementCourt();

    expect(routerNavigateSpy).toHaveBeenCalledWith(
      [
        `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_COURT_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_COURT_CHANGE_ROUTING_PATHS.children.change}`,
      ],
      {
        relativeTo: component['activatedRoute'],
      },
    );
  });

  it('should render the remove enforcement override summary card action as a link', () => {
    fixture.componentRef.setInput('hasAccountMaintenancePermission', true);
    fixture.detectChanges();

    const removeLink = fixture.nativeElement.querySelector(
      '#enforcement-override-summary-card-list .govuk-summary-card__action a',
    ) as HTMLAnchorElement;

    expect(removeLink.textContent?.trim()).toBe('Remove');
    expect(removeLink.classList.contains('govuk-link--no-visited-state')).toBe(true);
    expect(removeLink.getAttribute('href')).toBe(
      `/${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.children.remove}`,
    );
  });

  it('should navigate to the remove enforcement hold route', () => {
    const router = TestBed.inject(Router);
    const routerNavigateSpy = vi.spyOn(router, 'navigate');

    component.handleRemoveEnforcementHold();

    expect(routerNavigateSpy).toHaveBeenCalledWith(
      [
        `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.remove}`,
      ],
      {
        relativeTo: component['activatedRoute'],
      },
    );
  });

  it('should not render actions when permissions are missing', () => {
    const tabData = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
    tabData.enforcement_override = null;

    fixture.componentRef.setInput('tabData', tabData);
    fixture.componentRef.setInput('hasAccountMaintenancePermission', false);
    fixture.componentRef.setInput('hasEnterEnforcementPermission', false);
    fixture.detectChanges();

    const actionLinks = Array.from(
      fixture.nativeElement.querySelectorAll('div.govuk-grid-column-one-third p > a.govuk-link'),
    ) as HTMLAnchorElement[];

    expect(actionLinks).toHaveLength(0);
  });

  it('should navigate to the change collection order route with the current flag', () => {
    const router = TestBed.inject(Router);
    const routerNavigateSpy = vi.spyOn(router, 'navigate');

    component.handleChangeCollectionOrder();

    expect(routerNavigateSpy).toHaveBeenCalledWith(
      [`../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/collection-order/change`],
      {
        relativeTo: component['activatedRoute'],
        state: {
          currentCollectionOrderFlag:
            component.tabData.enforcement_overview.collection_order?.collection_order_flag ?? false,
        },
      },
    );
  });

  it('should navigate with a false collection order flag when collection order is missing', () => {
    const router = TestBed.inject(Router);
    const routerNavigateSpy = vi.spyOn(router, 'navigate');
    component.tabData = {
      ...component.tabData,
      enforcement_overview: {
        ...component.tabData.enforcement_overview,
        collection_order: null,
      },
    };

    component.handleChangeCollectionOrder();

    expect(routerNavigateSpy).toHaveBeenCalledWith(
      [`../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/collection-order/change`],
      {
        relativeTo: component['activatedRoute'],
        state: { currentCollectionOrderFlag: false },
      },
    );
  });
});
