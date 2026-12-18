import { FINES_PERMISSIONS } from '@app/constants/fines-permissions.constant';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { IOpalUserBusinessUnitUser } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { FINES_SUSPENSE_ITEM_ACTIONS } from '../constants/fines-suspense-item-actions.constant';
import { HistoryTransformationService } from '@hmcts/opal-frontend-common/services/history-transformation-service';
import { FINES_SUSPENSE_ITEM_HISTORY_MOCK } from '../mocks/fines-suspense-item-history.mock';
import { mapSuspenseHistory } from '../utils/fines-suspense-item-history.utils';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap, Data, provideRouter, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-suspense-item-summary.mock';
import { FinesSuspenseItemStore } from '../stores/fines-suspense-item.store';
import { FinesSuspenseItemResultsComponent } from './fines-suspense-item-results.component';

describe('FinesSuspenseItemResultsComponent', () => {
  let fixture: ComponentFixture<FinesSuspenseItemResultsComponent>;
  let routeParameters: BehaviorSubject<ParamMap>;
  let routeData: BehaviorSubject<Data>;

  beforeEach(async () => {
    routeData = new BehaviorSubject<Data>({ results: null });
    routeParameters = new BehaviorSubject(convertToParamMap({ suspenseItemId: '001234' }));
    await TestBed.configureTestingModule({
      imports: [FinesSuspenseItemResultsComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: routeParameters.value, data: routeData.value },
            paramMap: routeParameters.asObservable(),
            data: routeData.asObservable(),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(FinesSuspenseItemResultsComponent);
    TestBed.inject(FinesSuspenseItemStore).setSelectedBusinessUnit(11, 'Avon and Somerset');
    TestBed.inject(FinesSuspenseItemStore).setSearchCriteria({
      businessUnitId: 11,
      businessUnitName: 'Avon and Somerset',
      reference: '001234',
    });
    fixture.detectChanges();
  });

  afterEach(() => vi.restoreAllMocks());

  const setRoles = (roles: IOpalUserBusinessUnitUser[]) => {
    TestBed.inject(GlobalStore).setUserState({ ...structuredClone(OPAL_USER_STATE_MOCK), business_unit_users: roles });
  };
  const role = (businessUnitId: number, permissionId: number): IOpalUserBusinessUnitUser => ({
    business_unit_user_id: `TEST-${businessUnitId}`,
    business_unit_id: businessUnitId,
    permissions: [{ permission_id: permissionId, permission_name: 'Display wording is not an access rule' }],
  });
  const showResult = (balance = '125.50', businessUnitId = 22) => {
    routeData.next({
      results: {
        summary: {
          ...OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK,
          balance,
          business_unit_details: {
            business_unit_id: businessUnitId,
            business_unit_name: 'Displayed BU',
          },
        },
        historyRows: [],
        creatingTransactionDetails: null,
      },
    });
    fixture.detectChanges();
  };

  it.each([
    { name: 'view only', roles: [role(22, FINES_PERMISSIONS['view-suspense-items'])], allowed: false },
    { name: 'manage only', roles: [role(22, FINES_PERMISSIONS['manage-suspense-items'])], allowed: true },
    {
      name: 'manage in a different BU',
      roles: [role(11, FINES_PERMISSIONS['manage-suspense-items']), role(22, FINES_PERMISSIONS['view-suspense-items'])],
      allowed: false,
    },
    {
      name: 'manage in displayed BU and view elsewhere',
      roles: [role(11, FINES_PERMISSIONS['view-suspense-items']), role(22, FINES_PERMISSIONS['manage-suspense-items'])],
      allowed: true,
    },
    { name: 'no roles', roles: [], allowed: false },
  ])('checks the displayed item BU for $name', ({ roles, allowed }) => {
    setRoles(roles);
    showResult();
    expect(fixture.componentInstance.canManageSuspenseItem()).toBe(allowed);
    expect(fixture.nativeElement.querySelector('#suspense-item-management-actions') !== null).toBe(allowed);
    expect(fixture.nativeElement.querySelector('#suspense-item-balance').textContent).toContain('£125.50');
  });

  it('updates management controls when the displayed item or user permissions change', () => {
    setRoles([
      role(22, FINES_PERMISSIONS['manage-suspense-items']),
      role(35, FINES_PERMISSIONS['view-suspense-items']),
    ]);
    showResult();
    expect(fixture.nativeElement.querySelector('#suspense-item-management-actions')).not.toBeNull();
    showResult('0.00', 35);
    expect(fixture.nativeElement.querySelector('#suspense-item-management-actions')).toBeNull();
    setRoles([role(35, FINES_PERMISSIONS['manage-suspense-items'])]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#suspense-item-management-actions')).not.toBeNull();
    routeData.next({ results: null });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#suspense-item-management-actions')).toBeNull();
    expect(fixture.componentInstance.canManageSuspenseItem()).toBe(false);
  });

  describe.each(['0.00', '125.50'])('management actions for balance %s', (balance) => {
    it.each([
      ['Transfer to defendant', FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant],
      ['Transfer to HMCTS/Other', FINES_SUSPENSE_ITEM_ACTIONS.transferToHmctsOrOther],
      ['Repay to defendant', FINES_SUSPENSE_ITEM_ACTIONS.repayToDefendant],
      ['Repay to third party', FINES_SUSPENSE_ITEM_ACTIONS.repayToThirdParty],
      ['Reverse', FINES_SUSPENSE_ITEM_ACTIONS.reverse],
    ])('captures %s before requesting the rejection route for the displayed reference', (label, action) => {
      setRoles([role(22, FINES_PERMISSIONS['manage-suspense-items'])]);
      showResult(balance);
      const store = TestBed.inject(FinesSuspenseItemStore);
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockImplementation(async () => {
        expect(store.selectedAction()).toBe(action);
        return true;
      });
      const page: HTMLElement = fixture.nativeElement;
      const input = page.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!;
      input.value = '9999';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      page.querySelector<HTMLButtonElement>('.moj-button-menu__toggle-button')!.click();
      fixture.detectChanges();
      const button = Array.from(page.querySelectorAll('button')).find((item) => item.textContent?.trim() === label)!;
      button.click();
      expect(store.selectedAction()).toBe(action);
      expect(navigate).toHaveBeenCalledExactlyOnceWith(['/', 'fines', 'suspense-item', '001234', 'action-reject']);
      expect(store.searchCriteria()?.reference).toBe('001234');
      expect(fixture.componentInstance.stateUnsavedChanges).toBe(true);
    });
  });

  it('blocks action handling without permission, without a result, and during a search', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const store = TestBed.inject(FinesSuspenseItemStore);
    setRoles([role(22, FINES_PERMISSIONS['view-suspense-items'])]);
    showResult();
    fixture.componentInstance.handleActionSelected(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    setRoles([role(22, FINES_PERMISSIONS['manage-suspense-items'])]);
    fixture.componentInstance.isSearching.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#suspense-item-management-actions')).toBeNull();
    fixture.componentInstance.handleActionSelected(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    fixture.componentInstance.isSearching.set(false);
    routeData.next({ results: null });
    fixture.componentInstance.handleActionSelected(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    expect(store.selectedAction()).toBeNull();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('clears the selected action when a repeat search starts', () => {
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const store = TestBed.inject(FinesSuspenseItemStore);
    store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    fixture.componentInstance.handleFormSubmit({
      formData: { fsir_suspense_reference_number: '5678' },
      nestedFlow: false,
    });
    expect(store.selectedAction()).toBeNull();
  });

  it('switches between the populated found result and not-found content as resolved results change', () => {
    routeData.next({
      results: {
        summary: OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK,
        historyRows: mapSuspenseHistory(
          FINES_SUSPENSE_ITEM_HISTORY_MOCK,
          [],
          TestBed.inject(HistoryTransformationService),
        ),
        creatingTransactionDetails: 'Creating payment details',
      },
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Camden and Islington 1234',
    );
    expect(fixture.nativeElement.querySelector('#suspense-item-balance')?.textContent?.trim()).toBe('£125.50');
    expect(fixture.nativeElement.textContent).toContain('Creating payment details');
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(3);
    expect(fixture.nativeElement.textContent).not.toContain('This might be because:');

    routeData.next({ results: null });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toBe('Suspense item not found');
    expect(fixture.nativeElement.querySelector('app-fines-suspense-item-results-found')).toBeNull();
    expect(fixture.nativeElement.querySelector('#suspense-item-balance')).toBeNull();
  });

  it('updates the found child when new route data arrives and keeps draft reference edits out of the summary', () => {
    routeData.next({
      results: {
        summary: OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK,
        historyRows: mapSuspenseHistory(
          FINES_SUSPENSE_ITEM_HISTORY_MOCK,
          [],
          TestBed.inject(HistoryTransformationService),
        ),
        creatingTransactionDetails: 'Creating payment details',
      },
    });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const input = page.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!;
    input.value = '5678';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(page.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Camden and Islington 1234');
    expect(page.querySelector('.govuk-grid-column-full app-fines-suspense-item-results-found')).not.toBeNull();

    routeData.next({
      results: {
        summary: { ...OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK, suspense_item_number: '5678', balance: '0.00' },
        historyRows: [],
        creatingTransactionDetails: null,
      },
    });
    fixture.detectChanges();
    expect(page.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Camden and Islington 5678');
    expect(page.querySelector('#suspense-item-balance')?.textContent?.trim()).toBe('£0.00');
    expect(page.textContent).not.toContain('Creating payment details');
    expect(page.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(page.querySelectorAll('h1')).toHaveLength(1);
  });

  it('renders the exact not-found content and business-unit caption in the journey content column', () => {
    const page: HTMLElement = fixture.nativeElement;
    const content = page.querySelector('.govuk-grid-column-two-thirds')!;

    expect(content.querySelector('.govuk-caption-l')?.textContent).toBe('Avon and Somerset');
    expect(page.querySelectorAll('h1')).toHaveLength(1);
    expect(content.querySelector('h1')?.textContent).toBe('Suspense item not found');
    expect(content.querySelector('p')?.textContent).toBe('This might be because:');
    expect(Array.from(content.querySelectorAll('ul.govuk-list--bullet li'), (item) => item.textContent)).toEqual([
      'the reference number was entered incorrectly',
      'the suspense item does not exist in this business unit',
    ]);
    expect(content.querySelectorAll('h2, h3, h4, h5, h6')).toHaveLength(0);

    expect(content.querySelector('table, dl, button, a, select, input')).toBeNull();
    expect(content.textContent).not.toMatch(/History and notes|Transfer|Repay|Reverse|Add suspense note/);
  });

  it('passes the supplied business unit to the caption and search context', () => {
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;

    expect(page.querySelector('.govuk-caption-l')?.textContent?.trim()).toBe('Avon and Somerset');
    expect(page.querySelector('.govuk-body-s')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Searching items for Avon and Somerset',
    );

    TestBed.inject(FinesSuspenseItemStore).setSelectedBusinessUnit(35, 'West London');
    fixture.detectChanges();

    expect(page.querySelector('.govuk-caption-l')?.textContent?.trim()).toBe('West London');
    expect(page.querySelector('.govuk-body-s strong')?.textContent).toBe('West London');
  });

  it('renders a labelled text input and Search button above the not-found content', () => {
    const page: HTMLElement = fixture.nativeElement;
    const reference = page.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!;
    const search = page.querySelector<HTMLButtonElement>('#searchSuspenseItem')!;

    expect(page.querySelector('label[for="fsir_suspense_reference_number"]')?.textContent?.trim()).toBe(
      'Find suspense item',
    );
    expect(reference.type).toBe('text');
    expect(reference.name).toBe('fsir_suspense_reference_number');
    expect(reference.value).toBe('001234');
    expect(search.textContent?.trim()).toBe('Search');
    expect(search.type).toBe('submit');
    expect(
      reference.compareDocumentPosition(page.querySelector('h1')!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    reference.value = '5678';
    reference.dispatchEvent(new Event('input', { bubbles: true }));

    expect(reference.value).toBe('5678');
    expect(fixture.componentInstance.initialReference()).toBe('001234');
    expect(TestBed.inject(FinesSuspenseItemStore).selectedBusinessUnitId()).toBe(11);
  });

  it('does not invent a business-unit name when context is missing', () => {
    TestBed.inject(FinesSuspenseItemStore).resetStore();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;

    expect(page.querySelector('.govuk-caption-l')?.textContent).toBe('');
    expect(page.querySelector('.govuk-body-s strong')?.textContent).toBe('');
  });

  it('starts with an empty reference when the route has no reference', () => {
    vi.spyOn(TestBed.inject(ActivatedRoute).snapshot.paramMap, 'get').mockReturnValue(null);
    const emptyPage = TestBed.createComponent(FinesSuspenseItemResultsComponent);
    emptyPage.detectChanges();
    expect(emptyPage.nativeElement.querySelector('#fsir_suspense_reference_number').value).toBe('');
    emptyPage.destroy();
  });

  it('tracks reference edits and clears the warning on destruction without losing BU context', () => {
    const page: HTMLElement = fixture.nativeElement;
    const reference = page.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!;
    const store = TestBed.inject(FinesSuspenseItemStore);
    expect(store.unsavedChanges()).toBe(false);
    reference.value = '5678';
    reference.dispatchEvent(new Event('input', { bubbles: true }));
    expect(store.unsavedChanges()).toBe(true);
    expect(fixture.componentInstance['canDeactivate']()).toBe(false);
    fixture.destroy();
    expect(store.unsavedChanges()).toBe(false);
    expect(store.selectedBusinessUnitId()).toBe(11);
    expect(store.selectedBusinessUnitName()).toBe('Avon and Somerset');
  });

  it('opens the amended reference on Search while retaining the business unit', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const page: HTMLElement = fixture.nativeElement;
    const input = page.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!;
    input.value = '005678';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    page.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/', 'fines', 'suspense-item', '5678', 'results'], {
      onSameUrlNavigation: 'reload',
    });
    expect(TestBed.inject(FinesSuspenseItemStore).selectedBusinessUnitId()).toBe(11);
    expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(false);
    expect(TestBed.inject(FinesSuspenseItemStore).searchCriteria()).toEqual({
      businessUnitId: 11,
      businessUnitName: 'Avon and Somerset',
      reference: '5678',
    });
  });

  it.each(['cancelled', 'rejected'])(
    'restores the parent warning after %s navigation and allows a retry',
    async (outcome) => {
      const store = TestBed.inject(FinesSuspenseItemStore);
      const previousCriteria = store.searchCriteria();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
      if (outcome === 'cancelled') {
        navigate.mockResolvedValueOnce(false);
      } else {
        navigate.mockRejectedValueOnce(new Error('Lookup failed'));
      }
      const input = fixture.nativeElement.querySelector('#fsir_suspense_reference_number');
      input.value = '005678';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      const submit = () =>
        fixture.nativeElement
          .querySelector('form')
          .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      submit();
      await fixture.whenStable();
      expect(fixture.componentInstance['canDeactivate']()).toBe(false);
      expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(true);
      expect(input.value).toBe('5678');
      expect(store.searchCriteria()).toEqual(previousCriteria);

      navigate.mockResolvedValueOnce(true);
      submit();
      expect(fixture.componentInstance['canDeactivate']()).toBe(true);
      await fixture.whenStable();
      expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(false);
      expect(fixture.componentInstance['canDeactivate']()).toBe(true);
      expect(navigate).toHaveBeenCalledTimes(2);
      expect(store.searchCriteria()).toEqual({ ...previousCriteria, reference: '5678' });
    },
  );

  it.each(['cancelled', 'rejected'])(
    'keeps the displayed item context for an action after a %s repeat search',
    async (outcome) => {
      setRoles([role(11, FINES_PERMISSIONS['manage-suspense-items'])]);
      showResult('125.50', 11);
      const store = TestBed.inject(FinesSuspenseItemStore);
      const previousCriteria = store.searchCriteria();
      const previousResult = fixture.componentInstance.results();
      let cancelSearch!: (navigated: boolean) => void;
      let failSearch!: (error: Error) => void;
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockReturnValueOnce(
        new Promise<boolean>((resolve, reject) => {
          cancelSearch = resolve;
          failSearch = reject;
        }),
      );
      const page: HTMLElement = fixture.nativeElement;
      const input = page.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!;
      input.value = '5678';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      page.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      expect(store.searchCriteria()?.reference).toBe('5678');
      if (outcome === 'cancelled') {
        cancelSearch(false);
      } else {
        failSearch(new Error('Lookup failed'));
      }
      await vi.waitFor(() => expect(fixture.componentInstance.isSearching()).toBe(false));
      fixture.detectChanges();

      expect(store.searchCriteria()).toEqual(previousCriteria);
      expect(fixture.componentInstance.results()).toBe(previousResult);
      expect(input.value).toBe('5678');
      expect(store.unsavedChanges()).toBe(true);
      expect(fixture.componentInstance.isSearching()).toBe(false);
      expect(store.selectedAction()).toBeNull();

      navigate.mockImplementationOnce(async (commands) => {
        expect(store.searchCriteria()).toEqual(previousCriteria);
        expect(store.searchCriteria()?.reference).toBe(commands[3]);
        expect(store.selectedAction()).toBe(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
        return true;
      });
      page.querySelector<HTMLButtonElement>('#suspense-item-reverse')!.click();
      await fixture.whenStable();
      expect(navigate).toHaveBeenNthCalledWith(2, ['/', 'fines', 'suspense-item', '001234', 'action-reject']);
      expect(store.selectedAction()).toBe(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    },
  );

  it('does not restore a destroyed results form after a pending navigation fails', async () => {
    let failNavigation!: (error: Error) => void;
    vi.spyOn(TestBed.inject(Router), 'navigate').mockReturnValue(
      new Promise<boolean>((_resolve, reject) => {
        failNavigation = reject;
      }),
    );
    fixture.componentInstance.handleFormSubmit({
      formData: { fsir_suspense_reference_number: '005678' },
      nestedFlow: false,
    });
    const store = TestBed.inject(FinesSuspenseItemStore);
    const submittedCriteria = store.searchCriteria();
    fixture.destroy();
    failNavigation(new Error('Navigation failed after leaving'));
    await Promise.resolve();
    expect(store.unsavedChanges()).toBe(false);
    expect(store.searchCriteria()).toEqual(submittedCriteria);
  });

  it('ignores a second parent submission until the first navigation finishes', async () => {
    let finishNavigation!: (navigated: boolean) => void;
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockReturnValueOnce(new Promise<boolean>((resolve) => (finishNavigation = resolve)));
    const form = { formData: { fsir_suspense_reference_number: '5678' }, nestedFlow: false };
    fixture.componentInstance.handleFormSubmit(form);
    fixture.componentInstance.handleFormSubmit(form);
    expect(navigate).toHaveBeenCalledOnce();

    finishNavigation(false);
    await fixture.whenStable();
    navigate.mockResolvedValueOnce(true);
    fixture.componentInstance.handleFormSubmit(form);
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledTimes(2);
  });

  it('uses the displayed route reference for actions while ignoring unsubmitted edits', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    setRoles([role(22, FINES_PERMISSIONS['manage-suspense-items'])]);
    showResult();
    const page: HTMLElement = fixture.nativeElement;
    const input = page.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!;
    input.value = 'draft';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    fixture.componentInstance.handleActionSelected(FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant);
    expect(navigate).toHaveBeenLastCalledWith(['/', 'fines', 'suspense-item', '001234', 'action-reject']);

    routeParameters.next(convertToParamMap({ suspenseItemId: '005678' }));
    fixture.detectChanges();
    expect(input.value).toBe('005678');
    expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(false);
    fixture.componentInstance.handleActionSelected(FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant);
    expect(navigate).toHaveBeenLastCalledWith(['/', 'fines', 'suspense-item', '005678', 'action-reject']);
  });
});
