import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-account-party.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defendantAccountHeadingResolver } from '../routing/resolvers/defendant-account-heading.resolver';
import { FinesAccountStore } from '../stores/fines-acc.store';
import { FinesAccDefendantDetailsComponent } from './fines-acc-defendant-details.component';
import { IOpalFinesAccountDefendantDetailsHeader } from './interfaces/fines-acc-defendant-details-header.interface';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from './mocks/fines-acc-defendant-details-header.mock';

describe('Defendant Account Details navigation', () => {
  const detailsUrl = '/fines/account/defendant';
  const accountsUrl = OPAL_FINES_PATHS.defendantAccounts;
  const firstHeading: IOpalFinesAccountDefendantDetailsHeader = {
    ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK,
    defendant_account_id: '123',
    account_number: '123A',
    allow_writeoffs: true,
    version: '"6"',
  };
  const secondHeading: IOpalFinesAccountDefendantDetailsHeader = {
    ...firstHeading,
    defendant_account_id: '124',
    account_number: '124B',
    defendant_account_party_id: '125',
    allow_writeoffs: false,
    version: '"8"',
  };
  const laterAccountTabs = [
    {
      fragment: 'impositions',
      endpoint: 'impositions',
      body: OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK,
    },
    {
      fragment: 'defendant',
      endpoint: `${OPAL_FINES_PATHS.defendantAccountParties}/${secondHeading.defendant_account_party_id}`,
      body: OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK,
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'fines/account/defendant/:accountId/details',
            component: FinesAccDefendantDetailsComponent,
            resolve: { defendantAccountHeadingData: defendantAccountHeadingResolver },
          },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    TestBed.inject(GlobalStore).setUserState(OPAL_USER_STATE_MOCK);
  });

  it('renders the resolved Details heading and its ETag while closing entry for a mismatched defendant ID', async () => {
    const store = TestBed.inject(FinesAccountStore);
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(
      `${detailsUrl}/123/details#impositions`,
      FinesAccDefendantDetailsComponent,
    );
    const headingRequest = await vi.waitFor(() => http.expectOne(`${accountsUrl}/123/header-summary`));
    headingRequest.flush({ ...secondHeading, allow_writeoffs: true }, { headers: { ETag: '"11"' } });
    const component = await navigation;
    http
      .expectOne(`${accountsUrl}/123/impositions`)
      .flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, {
        headers: { ETag: '"11"' },
      });

    expect(component.accountId).toBe(123);
    expect(component.accountData.account_number).toBe(secondHeading.account_number);
    expect(component.accountData.version).toBe('"11"');
    expect(store.base_version()).toBe('"11"');
    expect(store.writeOffHeading()).toBeNull();
    http.verify();
  });

  it.each(laterAccountTabs)('reuses the route for a new account on $fragment', async ({ fragment, endpoint, body }) => {
    const lateRefresh = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    vi.spyOn(TestBed.inject(OpalFines), 'getDefendantAccountHeadingData')
      .mockReturnValueOnce(of(firstHeading))
      .mockReturnValueOnce(lateRefresh)
      .mockReturnValueOnce(of(secondHeading));
    const store = TestBed.inject(FinesAccountStore);
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const originalComponent = await harness.navigateByUrl(
      `${detailsUrl}/123/details#impositions`,
      FinesAccDefendantDetailsComponent,
    );
    const firstTab = http.expectOne(`${accountsUrl}/123/impositions`);
    expect(store.writeOffHeading()?.allowWriteOffs).toBe(true);

    originalComponent.refreshPage();
    const reusedComponent = await harness.navigateByUrl(
      `${detailsUrl}/124/details#${fragment}`,
      FinesAccDefendantDetailsComponent,
    );
    expect(reusedComponent).toBe(originalComponent);
    expect(reusedComponent.accountId).toBe(124);
    expect(reusedComponent.activeTab).toBe(fragment);
    expect(reusedComponent.accountData.account_number).toBe('124B');
    expect(store.writeOffHeading()).toMatchObject({ accountId: 124, allowWriteOffs: false });
    expect(lateRefresh.observed).toBe(false);

    http.expectOne(`${accountsUrl}/124/${endpoint}`).flush(body, { headers: { ETag: '"8"' } });
    if (!firstTab.cancelled) {
      firstTab.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, { headers: { ETag: '"6"' } });
    }
    lateRefresh.next({ ...firstHeading, version: '"7"' });
    lateRefresh.complete();
    harness.detectChanges();

    expect(reusedComponent.accountData.version).toBe('"8"');
    expect(store.account_id()).toBe(124);
    expect(store.base_version()).toBe('"8"');
    expect(store.hasVersionMismatch()).toBe(false);
    expect(store.writeOffHeading()).toMatchObject({ accountId: 124, allowWriteOffs: false });
    http.verify();
  });

  it('clears History and Notes rows and filter state while the next account loads', async () => {
    vi.spyOn(TestBed.inject(OpalFines), 'getDefendantAccountHeadingData')
      .mockReturnValueOnce(of(firstHeading))
      .mockReturnValueOnce(of(secondHeading));
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const historyUrl = (id: number) => `${detailsUrl}/${id}/details#history-and-notes`;
    const history = (noteText: string) => ({
      history_items: [{ type: 'Note', created_at: '2025-03-12T12:00:00Z', details: { noteText } }],
    });
    const firstNote = 'First account history entry';
    const secondNote = 'Second account history entry';
    const filterDetails = () =>
      harness.routeNativeElement!.querySelector<HTMLDetailsElement>(
        'app-fines-acc-history-and-notes-filter-form details',
      )!;
    const notesCheckbox = () =>
      harness.routeNativeElement!.querySelector<HTMLInputElement>('#history-and-notes-category-notes')!;

    const firstComponent = await harness.navigateByUrl(historyUrl(123), FinesAccDefendantDetailsComponent);
    http.expectOne(`${accountsUrl}/123/history`).flush(history(firstNote), { headers: { ETag: '"6"' } });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain(firstNote);

    filterDetails().open = true;
    filterDetails().dispatchEvent(new Event('toggle'));
    notesCheckbox().click();
    harness.detectChanges();
    expect(notesCheckbox().checked).toBe(true);

    const secondComponent = await harness.navigateByUrl(historyUrl(124), FinesAccDefendantDetailsComponent);
    expect(secondComponent).toBe(firstComponent);
    expect(secondComponent.accountId).toBe(124);
    const secondRequest = http.expectOne(`${accountsUrl}/124/history`);
    expect(harness.routeNativeElement?.textContent).not.toContain(firstNote);
    expect(harness.routeNativeElement?.textContent).not.toContain(secondNote);
    expect(filterDetails().open).toBe(false);
    expect(notesCheckbox().checked).toBe(false);

    secondRequest.flush(history(secondNote), { headers: { ETag: '"8"' } });
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain(secondNote);
    expect(harness.routeNativeElement?.textContent).not.toContain(firstNote);
    http.verify();
  });
});
