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
import { describe, expect, it, vi } from 'vitest';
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

  it.each(laterAccountTabs)('reuses the route for a new account on $fragment', async ({ fragment, endpoint, body }) => {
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
});
