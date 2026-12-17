import { FINES_PERMISSIONS } from '@app/constants/fines-permissions.constant';
import { Location } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';
import { routing as commonRoutes } from '@hmcts/opal-frontend-common/pages';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { IOpalFinesDraftAccountsResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-data.interface';
import { IOpalFinesDraftAccountsSummary } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-accounts-summary.interface';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesReportsSummaryListComponent } from '../../fines-reports/fines-reports-summary-list/fines-reports-summary-list.component';
import { finesReportsReportInstancesResolver } from '../../fines-reports/routing/resolvers/fines-reports-report-instances/fines-reports-report-instances.resolver';
import { FINES_FPU_BUSINESS_UNIT_SELECTION } from './constants/fines-fpu-to-publish-business-unit-selection.constant';
import { FINES_FPU_ROUTE_DATA_KEYS } from '../constants/fines-fpu-route-data-keys.constant';
import { FinesFpuTabsComponent } from '../fines-fpu-tabs/fines-fpu-tabs.component';
import { IFinesFpuBusinessUnit } from '../interfaces/fines-fpu-business-unit.interface';
import {
  FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
  FINES_FPU_PAYLOAD_USER_STATE_MOCK,
} from '../services/mocks/fines-fpu-payload.mock';
import { FinesFpuStore } from '../stores/fines-fpu.store';
import { FinesFpuToPublishFormComponent } from './fines-fpu-to-publish-form/fines-fpu-to-publish-form.component';
import { FinesFpuToPublishComponent } from './fines-fpu-to-publish.component';

describe('FinesFpuToPublishComponent', () => {
  const { fieldId } = FINES_FPU_BUSINESS_UNIT_SELECTION;
  const businessUnits: readonly IFinesFpuBusinessUnit[] = [
    { business_unit_id: 12, business_unit_name: 'North', ticket_count: 3 },
    { business_unit_id: 34, business_unit_name: 'Central', ticket_count: 8 },
  ];
  let fixture: ComponentFixture<FinesFpuToPublishComponent>;
  let store: InstanceType<typeof FinesFpuStore>;
  let element: HTMLElement;

  const formComponent = (): FinesFpuToPublishFormComponent =>
    fixture.debugElement.query(By.directive(FinesFpuToPublishFormComponent)).componentInstance;
  const checkbox = (id: string): HTMLInputElement => element.querySelector<HTMLInputElement>(`#${id}`)!;

  const draftAccountsFor = (units: readonly IFinesFpuBusinessUnit[]): IOpalFinesDraftAccountsResponse => {
    const summaries = units.flatMap((unit) =>
      Array.from({ length: unit.ticket_count }, (_, index) => ({
        ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
        draft_account_id: unit.business_unit_id * 100 + index,
        business_unit_id: unit.business_unit_id,
        account_snapshot: {
          ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK.account_snapshot,
          business_unit_name: unit.business_unit_name,
        },
      })),
    );
    return { count: summaries.length, summaries };
  };

  const createComponent = (): void => {
    fixture = TestBed.createComponent(FinesFpuToPublishComponent);
    fixture.componentRef.setInput('publishing', false);
    fixture.componentRef.setInput('tabData', draftAccountsFor(businessUnits));
    element = fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FinesFpuToPublishComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const userState = structuredClone(FINES_FPU_PAYLOAD_USER_STATE_MOCK);
    userState.business_unit_users = [12, 34, 56].map((businessUnitId) => ({
      business_unit_id: businessUnitId,
      business_unit_user_id: String(businessUnitId),
      permissions: [
        { permission_id: FINES_PERMISSIONS['publish-fixed-penalty'], permission_name: 'Publish Fixed Penalties' },
      ],
    }));
    TestBed.inject(GlobalStore).setUserState(userState);
    store = TestBed.inject(FinesFpuStore);
    store.setBusinessUnits(businessUnits);
    createComponent();
  });

  it('restores the stored selection into a pristine typed form and its checkbox controls', () => {
    store.setSelectedBusinessUnitIds([34]);
    fixture.detectChanges();

    expect(formComponent().form.getRawValue()).toEqual({ [fieldId]: [34] });
    expect(formComponent().form.pristine).toBe(true);
    expect(checkbox('fines-fpu-business-unit-12').checked).toBe(false);
    expect(checkbox('fines-fpu-business-unit-34').checked).toBe(true);
    expect(checkbox(fieldId).indeterminate).toBe(true);
    expect(fixture.componentInstance.stateUnsavedChanges).toBe(false);
    expect(store.unsavedChanges()).toBe(false);
  });

  it('writes checkbox selections through the dirty form to the store without enabling leave protection', () => {
    fixture.detectChanges();

    checkbox('fines-fpu-business-unit-12').click();
    fixture.detectChanges();

    const control = formComponent().form.controls[fieldId];
    expect(control.value).toEqual([12]);
    expect(control.dirty).toBe(true);
    expect(store.selectedBusinessUnitIds()).toEqual([12]);

    checkbox('fines-fpu-business-unit-34').click();
    fixture.detectChanges();

    expect(control.value).toEqual([12, 34]);
    expect(store.selectedBusinessUnitIds()).toEqual([12, 34]);
    expect(checkbox(fieldId).checked).toBe(true);

    checkbox(fieldId).click();
    fixture.detectChanges();

    expect(control.value).toEqual([]);
    expect(control.hasError('required')).toBe(true);
    expect(store.selectedBusinessUnitIds()).toEqual([]);
    expect(fixture.componentInstance.stateUnsavedChanges).toBe(false);
    expect(store.unsavedChanges()).toBe(false);
  });

  it('refreshes rows and external selections without emitting another selection or form value change', () => {
    store.setSelectedBusinessUnitIds([12]);
    fixture.detectChanges();

    const form = formComponent();
    const selectionChanged = vi.spyOn(form.selectionChanged, 'emit');
    const formValueChanged = vi.fn();
    const subscription = form.form.valueChanges.subscribe(formValueChanged);

    const refreshedUnits = [businessUnits[1], { business_unit_id: 56, business_unit_name: 'South', ticket_count: 4 }];
    store.setBusinessUnits(refreshedUnits);
    store.setSelectedBusinessUnitIds([56]);
    fixture.componentRef.setInput('tabData', draftAccountsFor(refreshedUnits));
    fixture.detectChanges();

    expect(element.querySelector('#fines-fpu-business-unit-12')).toBeNull();
    expect(checkbox('fines-fpu-business-unit-34').checked).toBe(false);
    expect(checkbox('fines-fpu-business-unit-56').checked).toBe(true);
    expect(form.form.getRawValue()).toEqual({ [fieldId]: [56] });
    expect(form.form.pristine).toBe(true);
    expect(selectionChanged).not.toHaveBeenCalled();
    expect(formValueChanged).not.toHaveBeenCalled();

    subscription.unsubscribe();
  });

  it('restores selections after the tab content is destroyed and recreated', () => {
    fixture.detectChanges();
    checkbox('fines-fpu-business-unit-34').click();
    fixture.detectChanges();

    fixture.destroy();
    createComponent();
    fixture.detectChanges();

    expect(formComponent().form.getRawValue()).toEqual({ [fieldId]: [34] });
    expect(formComponent().form.pristine).toBe(true);
    expect(checkbox('fines-fpu-business-unit-34').checked).toBe(true);
    expect(store.unsavedChanges()).toBe(false);
  });

  it('emits the drafts for the selected business unit when its form is submitted', () => {
    store.setSelectedBusinessUnitIds([12]);
    const publish = vi.fn();
    fixture.componentInstance.publishPayload.subscribe(publish);
    fixture.detectChanges();

    element.querySelector('form')!.requestSubmit();

    expect(publish).toHaveBeenCalledExactlyOnceWith(
      [1200, 1201, 1202].map((draftAccountId) => ({
        draftAccountId,
        accountStatus: 'Publishing Pending',
        reasonText: null,
        timelineData: null,
      })),
    );
  });
});

describe('FinesFpuToPublishComponent publication', () => {
  const uploadsUrl = '/fines/accounts/fixed-penalty-uploads';
  const draftAccountsUrl = OPAL_FINES_PATHS.draftAccounts;
  const selection = FINES_FPU_BUSINESS_UNIT_SELECTION;
  const publishButtonSelector = '#fines-fpu-register-and-publish';
  const successBannerSelector = '#fines-fpu-publish-success';
  const summarySelector = '.govuk-error-summary';

  const draftAccount = (
    draftAccountId: number,
    businessUnitId: number,
    businessUnitName: string,
  ): IOpalFinesDraftAccountsSummary => ({
    ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
    draft_account_id: draftAccountId,
    business_unit_id: businessUnitId,
    account_snapshot: {
      ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK.account_snapshot,
      business_unit_name: businessUnitName,
    },
  });
  const northDraft = draftAccount(101, 78, 'North');
  const centralDraft = draftAccount(201, 12, 'Central');
  const response = (...summaries: IOpalFinesDraftAccountsSummary[]): IOpalFinesDraftAccountsResponse => ({
    count: summaries.length,
    summaries,
  });

  let http: HttpTestingController;
  let globalStore: InstanceType<typeof GlobalStore>;
  let publishStore: InstanceType<typeof FinesFpuStore>;
  let resolvedDrafts: IOpalFinesDraftAccountsResponse;

  const publishButton = (page: HTMLElement) => page.querySelector<HTMLButtonElement>(publishButtonSelector)!;
  const setSelection = (harness: RouterTestingHarness, checkboxId: string = selection.fieldId): void => {
    harness.routeNativeElement!.querySelector<HTMLInputElement>('#' + checkboxId)!.click();
    harness.detectChanges();
  };
  const clickTab = async (harness: RouterTestingHarness, name: string): Promise<void> => {
    const link = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLAnchorElement>('nav a')).find(
      (tab) => tab.textContent?.trim() === name,
    );
    expect(link).toBeDefined();
    link!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
  };
  const expectDraftAccountsRead = () => {
    const request = http.expectOne((candidate) => candidate.method === 'GET' && candidate.url === draftAccountsUrl);
    expect(request.request.params.get('source')).toBe('VPFPO');
    expect(request.request.params.get('status')).toBe('Submitted');
    expect(request.request.params.getAll('business_unit')).toEqual(['78', '12', '90']);
    return request;
  };

  beforeEach(() => {
    resolvedDrafts = response(northDraft, centralDraft);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        provideLocationMocks(),
        provideRouter([
          {
            path: 'fines/accounts/fixed-penalty-uploads',
            component: FinesFpuTabsComponent,
            resolve: { [FINES_FPU_ROUTE_DATA_KEYS.draftAccounts]: () => resolvedDrafts },
          },
          {
            path: 'fines/reports/:reportTypeId',
            children: [
              {
                path: 'summary-list',
                component: FinesReportsSummaryListComponent,
                resolve: { reportInstances: finesReportsReportInstancesResolver },
              },
            ],
          },
          ...commonRoutes,
        ]),
        { provide: AppInsightsService, useValue: { logException: vi.fn() } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    globalStore = TestBed.inject(GlobalStore);
    globalStore.setUserState(structuredClone(FINES_FPU_PAYLOAD_USER_STATE_MOCK));
    publishStore = TestBed.inject(FinesFpuStore);
  });

  afterEach(() => http.verify());

  it('shows the selection error between the page heading and tabs and clears it after selection', async () => {
    const toPublishUrl = `${uploadsUrl}#to-publish`;
    const harness = await RouterTestingHarness.create(toPublishUrl);
    const page = harness.routeNativeElement!;
    const selectAll = page.querySelector<HTMLInputElement>('#' + selection.fieldId)!;
    const errorSelector = '#' + selection.errorId;
    const summaryLinkSelector = '.govuk-error-summary__list a';
    const button = publishButton(page);

    expect(button.type).toBe('submit');
    expect(button.form).toBe(page.querySelector('app-fines-fpu-to-publish form'));
    expect(button.disabled).toBe(false);
    expect(selectAll.checked).toBe(false);
    expect(page.querySelector(errorSelector)).toBeNull();

    button.click();
    harness.detectChanges();

    const summaryLink = page.querySelector<HTMLAnchorElement>(summaryLinkSelector)!;
    const summary = summaryLink.closest(summarySelector)!;
    const inlineError = page.querySelector<HTMLElement>(errorSelector)!;
    const fieldset = inlineError.closest('fieldset');
    expect(Array.from(page.querySelectorAll(`h1, ${summarySelector}, nav`))).toEqual([
      page.querySelector('h1'),
      summary,
      page.querySelector('nav'),
    ]);
    expect(document.activeElement).toBe(summary);
    expect(summaryLink.textContent?.trim()).toBe('Select 1 or more business units');
    expect(inlineError.textContent).toContain('Select 1 or more business units');
    expect(fieldset?.getAttribute('aria-describedby')).toBe(inlineError.id);
    expect(fieldset?.contains(selectAll)).toBe(true);

    expect(summaryLink.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))).toBe(false);
    await harness.fixture.whenStable();
    expect(document.activeElement).toBe(selectAll);
    expect(TestBed.inject(Router).url).toBe(toPublishUrl);

    button.click();
    harness.detectChanges();
    expect(document.activeElement).toBe(page.querySelector(summarySelector));

    setSelection(harness, 'fines-fpu-business-unit-78');

    expect(publishStore.selectedBusinessUnitIds()).toEqual([78]);
    expect(page.querySelector(summarySelector)).toBeNull();
    expect(page.querySelector(errorSelector)).toBeNull();
    expect(fieldset?.hasAttribute('aria-describedby')).toBe(false);
    http.expectNone({ method: 'PATCH', url: draftAccountsUrl });
  });

  it('clears the selection error when leaving and returning to To publish', async () => {
    const harness = await RouterTestingHarness.create(uploadsUrl);
    const page = harness.routeNativeElement!;
    publishButton(page).click();
    harness.detectChanges();
    expect(page.querySelector(summarySelector)).not.toBeNull();

    await clickTab(harness, 'Published');
    expect(page.querySelector(summarySelector)).toBeNull();
    expect(document.activeElement).toBe(page.querySelector('h1'));

    await clickTab(harness, 'To publish');
    expectDraftAccountsRead().flush(resolvedDrafts);
    harness.detectChanges();

    expect(publishButton(page)).not.toBeNull();
    expect(page.querySelector(summarySelector)).toBeNull();
    expect(page.querySelector('#' + selection.errorId)).toBeNull();
    http.expectNone({ method: 'PATCH', url: draftAccountsUrl });
  });

  it('submits selected drafts once, then clears the cache and refreshes the list after acceptance', async () => {
    resolvedDrafts = response(northDraft, northDraft, centralDraft);
    const opalFines = TestBed.inject(OpalFines);
    const clear = vi.spyOn(opalFines, 'clearDraftAccountsCache');
    const read = vi.spyOn(opalFines, 'getDraftAccounts');
    const harness = await RouterTestingHarness.create(uploadsUrl);
    const page = harness.routeNativeElement!;
    setSelection(harness, 'fines-fpu-business-unit-78');

    const button = publishButton(page);
    button.focus();
    button.click();
    harness.detectChanges();
    expect(button.disabled).toBe(false);
    expect(document.activeElement?.id).toBe('fines-fpu-heading');
    button.click();

    const patchRequest = http.expectOne({ method: 'PATCH', url: draftAccountsUrl });
    expect(patchRequest.request.body).toEqual([
      { draftAccountId: 101, accountStatus: 'Publishing Pending', reasonText: null, timelineData: null },
    ]);
    expect(clear).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();

    const selectedCheckbox = page.querySelector<HTMLInputElement>('#fines-fpu-business-unit-78')!;
    selectedCheckbox.focus();
    expect(document.activeElement).toBe(selectedCheckbox);
    patchRequest.flush({ successfully_processed: [101], failed_to_process: [] });
    harness.detectChanges();
    await harness.fixture.whenStable();

    expect(clear).toHaveBeenCalledOnce();
    expect(read).toHaveBeenCalledOnce();
    expect(clear.mock.invocationCallOrder[0]).toBeLessThan(read.mock.invocationCallOrder[0]);
    expect(document.activeElement?.id).toBe('fines-fpu-heading');
    expectDraftAccountsRead().flush(response(centralDraft));
    harness.detectChanges();

    expect(publishStore.selectedBusinessUnitIds()).toEqual([]);
    expect(page.querySelector('table')?.textContent).toContain('Central');
    expect(page.querySelector('#fines-fpu-business-unit-78')).toBeNull();
    expect(page.querySelector(successBannerSelector)?.textContent).toContain(
      '1 Fixed Penalty ticket has been submitted for publishing.',
    );

    page.querySelector<HTMLButtonElement>(successBannerSelector + ' button')!.click();
    harness.detectChanges();

    expect(page.querySelector(successBannerSelector)).toBeNull();
    expect(document.activeElement?.id).toBe('fines-fpu-heading');
  });

  it.each([
    { status: 409, alternateTab: null },
    { status: 500, alternateTab: 'Upload errors' },
  ])('retains the selection and shows the standard error after HTTP $status', async ({ status, alternateTab }) => {
    const harness = await RouterTestingHarness.create(uploadsUrl);
    const page = harness.routeNativeElement!;
    setSelection(harness, 'fines-fpu-business-unit-78');
    publishButton(page).click();

    const pendingPatch = http.expectOne({ method: 'PATCH', url: draftAccountsUrl });
    if (alternateTab) {
      await clickTab(harness, alternateTab);
      expect(page.querySelector(publishButtonSelector)).toBeNull();
      expect(pendingPatch.cancelled).toBe(false);
    }

    pendingPatch.flush(
      { title: 'Publication unavailable', status, detail: 'Try again later', retriable: true },
      { status, statusText: 'Publication unavailable' },
    );
    harness.detectChanges();

    expect(globalStore.bannerError()).toMatchObject({ error: true, title: 'Publication unavailable' });
    expect(page.querySelector(successBannerSelector)).toBeNull();
    http.expectNone((request) => request.method === 'GET' && request.url === draftAccountsUrl);

    if (alternateTab) {
      await clickTab(harness, 'To publish');
      expectDraftAccountsRead().flush(resolvedDrafts);
      harness.detectChanges();
    }

    expect(publishStore.selectedBusinessUnitIds()).toEqual([78]);
    expect(publishButton(page).disabled).toBe(false);
    http.expectNone({ method: 'PATCH', url: draftAccountsUrl });

    publishButton(page).click();
    const retry = http.expectOne({ method: 'PATCH', url: draftAccountsUrl });
    expect(retry.request.body).toEqual(pendingPatch.request.body);
    retry.flush({ successfully_processed: [101], failed_to_process: [] });
    harness.detectChanges();
    await harness.fixture.whenStable();
    expectDraftAccountsRead().flush(response(centralDraft));
  });

  it('ignores repeat clicks before the next render and allows a new batch after refresh', async () => {
    const harness = await RouterTestingHarness.create(uploadsUrl);
    const page = harness.routeNativeElement!;
    setSelection(harness, 'fines-fpu-business-unit-78');
    const button = publishButton(page);
    button.click();
    button.click();
    http
      .expectOne({ method: 'PATCH', url: draftAccountsUrl })
      .flush({ successfully_processed: [101], failed_to_process: [] });

    // The old button and rows are still rendered until the next change detection pass.
    button.click();
    http.expectNone({ method: 'PATCH', url: draftAccountsUrl });
    harness.detectChanges();
    await harness.fixture.whenStable();
    expectDraftAccountsRead().flush(response(centralDraft));
    harness.detectChanges();
    expect(page.querySelector(successBannerSelector)?.textContent).toContain('1 Fixed Penalty ticket');

    setSelection(harness, 'fines-fpu-business-unit-12');
    publishButton(page).click();
    const nextBatch = http.expectOne({ method: 'PATCH', url: draftAccountsUrl });
    expect(nextBatch.request.body).toMatchObject([{ draftAccountId: 201 }]);
    nextBatch.flush({ successfully_processed: [201], failed_to_process: [] });
    harness.detectChanges();
    await harness.fixture.whenStable();
    expectDraftAccountsRead().flush(response());
  });

  it('ignores an empty repeat submission without validating or moving focus until the form is replaced', async () => {
    const harness = await RouterTestingHarness.create(uploadsUrl);
    const page = harness.routeNativeElement!;
    const checkboxId = 'fines-fpu-business-unit-78';
    const button = publishButton(page);
    setSelection(harness, checkboxId);
    button.click();
    const pendingPatch = http.expectOne({ method: 'PATCH', url: draftAccountsUrl });

    setSelection(harness, checkboxId);
    button.focus();
    button.click();
    harness.detectChanges();
    expect(document.activeElement).toBe(button);
    expect(page.querySelector(summarySelector)).toBeNull();
    expect(page.querySelector('#' + selection.errorId)).toBeNull();
    http.expectNone({ method: 'PATCH', url: draftAccountsUrl });

    pendingPatch.flush({ successfully_processed: [101], failed_to_process: [] });
    harness.detectChanges();
    await harness.fixture.whenStable();
    const refresh = expectDraftAccountsRead();
    expect(page.querySelector(summarySelector)).toBeNull();
    expect(document.activeElement).toBe(page.querySelector('h1'));

    refresh.flush(response(centralDraft));
    harness.detectChanges();
    expect(document.activeElement).toBe(page.querySelector('h1'));
    expect(page.querySelector(successBannerSelector)).not.toBeNull();
  });

  it('cancels the pending revisit GET as soon as the PATCH succeeds, then displays the fresh rows', async () => {
    const harness = await RouterTestingHarness.create(uploadsUrl);
    const page = harness.routeNativeElement!;
    setSelection(harness, 'fines-fpu-business-unit-78');
    publishButton(page).click();
    const pendingPatch = http.expectOne({ method: 'PATCH', url: draftAccountsUrl });
    await clickTab(harness, 'Published');
    await clickTab(harness, 'To publish');
    const revisit = expectDraftAccountsRead();
    expect(revisit.cancelled).toBe(false);

    pendingPatch.flush({ successfully_processed: [101], failed_to_process: [] });
    expect(revisit.cancelled).toBe(true);
    harness.detectChanges();
    await harness.fixture.whenStable();
    expectDraftAccountsRead().flush(response(centralDraft));
    harness.detectChanges();
    expect(page.querySelector('table')?.textContent).toContain('Central');
    expect(page.querySelector(successBannerSelector)).not.toBeNull();
    expect(globalStore.bannerError().error).toBeFalsy();
  });

  it('shows the shared error page when the fresh GET after publication returns a non-retriable 500', async () => {
    const harness = await RouterTestingHarness.create(uploadsUrl);
    setSelection(harness);
    publishButton(harness.routeNativeElement!).click();
    http.expectOne({ method: 'PATCH', url: draftAccountsUrl }).flush({
      successfully_processed: [101, 201],
      failed_to_process: [],
    });
    harness.detectChanges();
    await harness.fixture.whenStable();

    expectDraftAccountsRead().flush(
      { status: 500, retriable: false, operation_id: 'refresh-operation' },
      { status: 500, statusText: 'Internal Server Error' },
    );
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/error/internal-server');
    expect(harness.routeNativeElement?.textContent).toContain('refresh-operation');
  });

  it('focuses the heading when browser Back removes a focused success banner', async () => {
    const harness = await RouterTestingHarness.create(uploadsUrl);
    const page = harness.routeNativeElement!;
    await clickTab(harness, 'Published');
    await clickTab(harness, 'To publish');
    expectDraftAccountsRead().flush(resolvedDrafts);
    harness.detectChanges();
    setSelection(harness, 'fines-fpu-business-unit-78');
    publishButton(page).click();
    http
      .expectOne({ method: 'PATCH', url: draftAccountsUrl })
      .flush({ successfully_processed: [101], failed_to_process: [] });
    harness.detectChanges();
    await harness.fixture.whenStable();
    expectDraftAccountsRead().flush(response(centralDraft));
    harness.detectChanges();
    const dismiss = page.querySelector<HTMLButtonElement>(successBannerSelector + ' button')!;
    dismiss.focus();
    expect(document.activeElement).toBe(dismiss);

    const router = TestBed.inject(Router);
    router.setUpLocationChangeListener();
    TestBed.inject(Location).back();
    await vi.waitFor(() => expect(router.url).toBe(uploadsUrl + '#published'));
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(page.querySelector(successBannerSelector)).toBeNull();
    expect(document.activeElement).toBe(page.querySelector('h1'));
  });

  it.each(['Published', 'Upload errors'])('clears the publication error when switching to %s', async (tab) => {
    const harness = await RouterTestingHarness.create(uploadsUrl);
    setSelection(harness);
    publishButton(harness.routeNativeElement!).click();
    http
      .expectOne({ method: 'PATCH', url: draftAccountsUrl })
      .flush(
        { title: 'Publication unavailable', status: 409, retriable: true },
        { status: 409, statusText: 'Conflict' },
      );
    expect(globalStore.bannerError().error).toBe(true);

    await clickTab(harness, tab);

    expect(globalStore.bannerError().error).toBeNull();
  });

  it('preserves the Reports resolver error and its operation ID when leaving uploads', async () => {
    const harness = await RouterTestingHarness.create(uploadsUrl);
    globalStore.setBannerError({
      error: true,
      title: 'Publication unavailable',
      message: 'Try again',
      operationId: null,
    });

    const navigation = harness.navigateByUrl('/fines/reports/0/summary-list', FinesReportsSummaryListComponent);
    const reports = await vi.waitFor(() =>
      http.expectOne((request) => request.url === OPAL_FINES_PATHS.reportInstances),
    );
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-heading')).not.toBeNull();

    reports.flush(
      { title: 'Reports unavailable', detail: 'Try again later', retriable: true, operation_id: 'reports-operation' },
      { status: 503, statusText: 'Service Unavailable' },
    );
    await navigation;

    expect(harness.routeNativeElement?.querySelector('#reports-summary-list-load-error')).not.toBeNull();
    expect(globalStore.bannerError()).toEqual({
      error: true,
      title: 'Reports unavailable',
      message: 'Try again later',
      operationId: 'reports-operation',
    });
  });

  it('does not submit if publication permission has been removed since selection', async () => {
    const harness = await RouterTestingHarness.create(uploadsUrl);
    setSelection(harness, 'fines-fpu-business-unit-78');
    globalStore.setUserState({ ...globalStore.userState(), business_unit_users: [] });

    publishButton(harness.routeNativeElement!).click();

    http.expectNone({ method: 'PATCH', url: draftAccountsUrl });
  });

  it('refreshes without a success banner when the response accepts no drafts', async () => {
    resolvedDrafts = response(northDraft);
    const harness = await RouterTestingHarness.create(uploadsUrl);
    const page = harness.routeNativeElement!;
    setSelection(harness);
    publishButton(page).click();

    http.expectOne({ method: 'PATCH', url: draftAccountsUrl }).flush({
      successfully_processed: [],
      failed_to_process: [101],
    });
    harness.detectChanges();
    await harness.fixture.whenStable();
    expectDraftAccountsRead().flush(response(northDraft));
    harness.detectChanges();

    expect(page.querySelector(successBannerSelector)).toBeNull();
    expect(page.querySelector('table')?.textContent).toContain('North');
  });

  it('recreates the active publish panel while keeping its pending request and ignoring repeat submissions', async () => {
    const harness = await RouterTestingHarness.create(uploadsUrl);
    const page = harness.routeNativeElement!;
    const originalPanel = page.querySelector('app-fines-fpu-to-publish');
    expect(originalPanel).not.toBeNull();
    setSelection(harness);
    publishButton(page).click();
    const pendingPatch = http.expectOne({ method: 'PATCH', url: draftAccountsUrl });

    await clickTab(harness, 'Published');
    expect(page.querySelector('app-fines-fpu-to-publish')).toBeNull();
    expect(pendingPatch.cancelled).toBe(false);
    await clickTab(harness, 'To publish');
    expect(page.querySelector('app-fines-fpu-to-publish')).toBeNull();
    expectDraftAccountsRead().flush(resolvedDrafts);
    harness.detectChanges();

    const button = publishButton(page);
    expect(page.querySelector('app-fines-fpu-to-publish')).not.toBe(originalPanel);
    expect(button.form?.getAttribute('aria-busy')).toBe('true');
    expect(button.disabled).toBe(false);
    button.form!.requestSubmit();
    http.expectNone({ method: 'PATCH', url: draftAccountsUrl });
    const checkbox = page.querySelector<HTMLInputElement>('#fines-fpu-business-unit-78')!;
    checkbox.focus();
    expect(document.activeElement).toBe(checkbox);

    pendingPatch.flush({ successfully_processed: [101, 201], failed_to_process: [] });
    harness.detectChanges();
    await harness.fixture.whenStable();
    expectDraftAccountsRead().flush(response());
    harness.detectChanges();

    expect(page.querySelector('#fines-fpu-empty')).not.toBeNull();
    expect(document.activeElement?.id).toBe('fines-fpu-heading');
  });

  it('submits multiple business units and presents the accepted ticket total when returning to To publish', async () => {
    const harness = await RouterTestingHarness.create(uploadsUrl);
    const page = harness.routeNativeElement!;
    setSelection(harness);
    publishButton(page).click();
    const pendingPatch = http.expectOne({ method: 'PATCH', url: draftAccountsUrl });
    expect(pendingPatch.request.body.map((draft: { draftAccountId: number }) => draft.draftAccountId)).toEqual([
      101, 201,
    ]);

    await clickTab(harness, 'Published');
    expect(page.querySelector(successBannerSelector)).toBeNull();
    pendingPatch.flush({ successfully_processed: [101, 201], failed_to_process: [] });
    harness.detectChanges();
    await harness.fixture.whenStable();

    await clickTab(harness, 'To publish');
    expectDraftAccountsRead().flush(response());
    harness.detectChanges();

    expect(page.querySelector(successBannerSelector)?.textContent).toContain(
      '2 Fixed Penalty tickets have been submitted for publishing.',
    );
    expect(page.querySelector('#fines-fpu-empty')).not.toBeNull();
  });
});
