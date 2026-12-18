import { appHttpErrorInterceptor } from '@app/interceptors/app-http-error.interceptor';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK } from './mocks/opal-fines-suspense-item-summary.mock';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK } from './mocks/opal-fines-suspense-item-summary-empty.mock';
import { OPAL_FINES_SOURCE_MAPPINGS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-source-mappings.mock';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpResponse, provideHttpClient, withInterceptors, withInterceptorsFromDi } from '@angular/common/http';
import { httpRetryInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-retry';
import { IOpalFinesCourt } from '@services/fines/opal-fines-service/interfaces/opal-fines-court.interface';
import { IOpalFinesCourtRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-court-ref-data.interface';
import { IOpalFinesInterfaceJobsSummaryResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-interface-jobs-summary-response.interface';
import { IOpalFinesLocalJusticeArea } from '@services/fines/opal-fines-service/interfaces/opal-fines-local-justice-area.interface';
import { IOpalFinesLocalJusticeAreaRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-local-justice-area-ref-data.interface';
import { OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK } from './mocks/opal-fines-business-unit-ref-data.mock';
import { OPAL_FINES_BUSINESS_UNIT_OUTSTANDING_AUTO_PAYMENT_COUNTS_MOCK } from './mocks/opal-fines-business-unit-outstanding-auto-payment-counts.mock';
import { OPAL_FINES_COURT_REF_DATA_MOCK } from './mocks/opal-fines-court-ref-data.mock';
import { OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK } from './mocks/opal-fines-local-justice-area-ref-data.mock';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IOpalFinesOffencesRefData } from './interfaces/opal-fines-offences-ref-data.interface';
import { OPAL_FINES_OFFENCES_REF_DATA_MOCK } from './mocks/opal-fines-offences-ref-data.mock';
import { IOpalFinesResults } from './interfaces/opal-fines-results.interface';
import { IOpalFinesResultsRefData } from './interfaces/opal-fines-results-ref-data.interface';
import { OPAL_FINES_RESULTS_REF_DATA_MOCK } from './mocks/opal-fines-results-ref-data.mock';
import { OPAL_FINES_RESULT_REF_DATA_MOCK } from './mocks/opal-fines-result-ref-data.mock';
import { IOpalFinesMajorCreditor } from './interfaces/opal-fines-major-creditor.interface';
import { IOpalFinesMajorCreditorRefData } from './interfaces/opal-fines-major-creditor-ref-data.interface';
import { OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK } from './mocks/opal-fines-major-creditor-ref-data.mock';
import { FINES_MAC_PAYLOAD_ADD_ACCOUNT } from '../../fines-mac/services/fines-mac-payload/mocks/fines-mac-payload-add-account.mock';
import { OPAL_FINES_DRAFT_ADD_ACCOUNT_PAYLOAD_MOCK } from './mocks/opal-fines-draft-add-account-payload.mock';
import { OPAL_FINES_DRAFT_ACCOUNT_PARAMS_MOCK } from './mocks/opal-fines-draft-account-params.mock';
import { OPAL_FINES_DRAFT_ACCOUNTS_MOCK } from './mocks/opal-fines-draft-accounts.mock';
import { OPAL_FINES_BUSINESS_UNIT_NON_SNAKE_CASE_MOCK } from './mocks/opal-fines-business-unit-non-snake-case.mock';
import { OPAL_FINES_OFFENCE_DATA_NON_SNAKE_CASE_MOCK } from './mocks/opal-fines-offence-data-non-snake-case.mock';
import { OPAL_FINES_SEARCH_OFFENCES_PARAMS_MOCK } from './mocks/opal-fines-search-offences-params.mock';
import { OPAL_FINES_SEARCH_OFFENCES_MOCK } from './mocks/opal-fines-search-offences.mock';
import { IFinesMacAddAccountPayload } from '../../fines-mac/services/fines-mac-payload/interfaces/fines-mac-payload-add-account.interfaces';
import { IFinesMacAddAccountRequestPayload } from '../../fines-mac/services/fines-mac-payload/interfaces/fines-mac-payload-add-account-request.interface';
import { IFinesMacReplaceAccountRequestPayload } from '../../fines-mac/services/fines-mac-payload/interfaces/fines-mac-payload-replace-account-request.interface';
import { OPAL_FINES_PATCH_DELETE_ACCOUNT_PAYLOAD_MOCK } from './mocks/opal-fines-patch-delete-account-payload.mock';
import { OPAL_FINES_DRAFT_ACCOUNTS_PATCH_PAYLOAD_MOCK } from './mocks/opal-fines-draft-accounts-patch-payload.mock';
import { OPAL_FINES_PROSECUTOR_REF_DATA_MOCK } from './mocks/opal-fines-prosecutor-ref-data.mock';
import { IOpalFinesProsecutor } from './interfaces/opal-fines-prosecutor.interface';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from '../../fines-acc/fines-acc-defendant-details/mocks/fines-acc-defendant-details-header.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK } from './mocks/opal-fines-account-defendant-at-a-glance.mock';
import { OPAL_FINES_ACCOUNT_MINOR_CREDITOR_AT_A_GLANCE_WITH_DEFENDANT_MOCK } from './mocks/opal-fines-account-minor-creditor-at-a-glance-with-defendant.mock';
import { OPAL_FINES_ADD_NOTE_PAYLOAD_MOCK } from './mocks/opal-fines-add-note-payload.mock';
import { OPAL_FINES_ADD_NOTE_RESPONSE_MOCK } from './mocks/opal-fines-add-note-response.mock';
import { IOpalFinesAddNotePayload } from './interfaces/opal-fines-add-note.interface';
import { IOpalFinesAmendPaymentTermsPayload } from './interfaces/opal-fines-amend-payment-terms-payload.interface';
import { OPAL_FINES_AMEND_PAYMENT_TERMS_PAY_IN_FULL_PAYLOAD_MOCK } from './mocks/opal-fines-amend-payment-terms-pay-in-full.mock';
import { OPAL_FINES_AMEND_PAYMENT_TERMS_LUMP_SUM_PAYLOAD_MOCK } from './mocks/opal-fines-amend-payment-terms-lump-sum.mock';
import { OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK } from './mocks/opal-fines-defendant-account-response-individual.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK } from './mocks/opal-fines-account-defendant-account-party.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK } from './mocks/opal-fines-account-defendant-details-enforcement-tab-ref-data.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from './mocks/opal-fines-account-defendant-details-impositions.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK } from './mocks/opal-fines-account-defendant-details-payment-terms-latest.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK } from './mocks/opal-fines-account-defendant-details-history-and-notes-tab-ref-data.mock';
import { OPAL_FINES_DEFENDANT_ACCOUNT_SEARCH_PARAMS_INDIVIDUAL_MOCK } from './mocks/opal-fines-defendant-account-search-params.mock';
import { OPAL_FINES_CREDITOR_ACCOUNTS_RESPONSE_MOCK } from './mocks/opal-fines-creditor-account-response-minor-creditor.mock';
import { OPAL_FINES_CREDITOR_ACCOUNT_SEARCH_PARAMS_INDIVIDUAL_MOCK } from './mocks/opal-fines-creditor-account-search-params.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PARENT_OR_GUARDIAN_TAB_REF_DATA_MOCK } from './mocks/opal-fines-account-defendant-details-parent-or-guardian-tab-ref-data.mock';
import { of } from 'rxjs';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_FIXED_PENALTY_MOCK } from './mocks/opal-fines-account-defendant-details-fixed-penalty.mock';
import { IOpalFinesResultRefData } from './interfaces/opal-fines-result-ref-data.interface';
import { FINES_ACC_MINOR_CREDITOR_DETAILS_HEADER_MOCK } from '../../fines-acc/fines-acc-minor-creditor-details/mocks/fines-acc-minor-creditor-details-header.mock';
import { IOpalFinesEnforcersRefData } from './interfaces/opal-fines-enforcers-ref-data.interface';
import { IOpalFinesEnforcer } from './interfaces/opal-fines-enforcer.interface';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Router } from '@angular/router';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IS_LEGACY_MODE_FEATURE_FLAG } from '@app/flows/fines/constants/environment-feature-flags.constant';
import { IOpalFinesApr } from './interfaces/opal-fines-apr.interface';
import { OPAL_FINES_ENFORCER_MOCK } from './mocks/opal-fines-enforcer.mock';
import { OPAL_FINES_MINOR_CREDITOR_UPDATE_PAYLOAD_MOCK } from './mocks/opal-fines-minor-creditor-update-payload.mock';
import { OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_MOCK } from './mocks/opal-fines-account-minor-creditor-creditor.mock';
import { OPAL_FINES_CENTRAL_FUND_RESPONSE_MOCK } from './mocks/opal-fines-central-funds-response.mock';
import { OPAL_FINES_DEFENDANT_ACCOUNT_HISTORY_PARAMS_MOCK } from './mocks/opal-fines-defendant-account-history-params.mock';
import { FINES_ACC_MAJOR_CREDITOR_DETAILS_HEADER_MOCK } from '../../fines-acc/fines-acc-major-creditor-details/mocks/fines-acc-major-creditor-details-header.mock';
import { OPAL_FINES_ACCOUNT_MAJOR_CREDITOR_AT_A_GLANCE_MOCK } from './mocks/opal-fines-account-major-creditor-at-a-glance-with-defendant.mock';
import { OPAL_FINES_ACCOUNT_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK } from './mocks/opal-fines-account-major-creditor-details-history-and-notes-tab-ref-data.mock';
import { OPAL_FINES_MAJOR_CREDITOR_ACCOUNT_HISTORY_PARAMS_MOCK } from './mocks/opal-fines-major-creditor-account-history-params.mock';
import { OPAL_FINES_ACCOUNT_MINOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK } from './mocks/opal-fines-account-minor-creditor-details-history-and-notes-tab-ref-data.mock';
import { OPAL_FINES_MINOR_CREDITOR_ACCOUNT_HISTORY_PARAMS_MOCK } from './mocks/opal-fines-minor-creditor-account-history-params.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_CONSOLIDATED_ACCOUNTS_MOCK } from './mocks/opal-fines-account-defendant-details-consolidated-accounts.mock';
import { IOpalFinesReport } from './interfaces/opal-fines-report.interface';
import { IOpalFinesReportInstancesResponse } from './interfaces/opal-fines-report-instances-response.interface';

const INTERFACE_JOBS_SUMMARY_RESPONSE: IOpalFinesInterfaceJobsSummaryResponse = {
  interface_jobs: [
    {
      business_unit_name: 'Camberwell Green',
      completed_datetime: null,
      created_datetime: '2026-09-03T10:15:00.000Z',
      file_name: 'payments_20260903_natwest_001.dat',
      interface_file_id: 501,
      interface_job_id: 1001,
      source: 'NATWEST',
      status: 'CREATED',
    },
  ],
};

describe('OpalFines', () => {
  let service: OpalFines;
  let httpMock: HttpTestingController;

  function mockHeaders(getFn: (name: string) => string | null) {
    return { get: getFn } as unknown as HttpResponse<unknown>['headers'];
  }

  const buildAddRequest = (payload: IFinesMacAddAccountPayload): IFinesMacAddAccountRequestPayload => {
    return {
      business_unit_id: payload.business_unit_id!,
      account: payload.account,
      account_type: payload.account_type!,
      account_status: payload.account_status,
      status_message: null,
      source: 'MAC',
    };
  };

  const buildReplaceRequest = (payload: IFinesMacAddAccountPayload): IFinesMacReplaceAccountRequestPayload => {
    return {
      business_unit_id: payload.business_unit_id!,
      account: payload.account,
      account_type: payload.account_type!,
      account_status: payload.account_status,
    };
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        OpalFines,
        provideHttpClient(withInterceptors([httpRetryInterceptor]), withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(OpalFines);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('requests a suspense summary with its BU and encoded reference, preserving the response', () => {
    const received = vi.fn();
    service.getSuspenseItemSummary(22, '001234/5').subscribe(received);
    const request = httpMock.expectOne('/opal-fines-service/suspense-accounts/22/suspense-items/001234%2F5/summary');
    expect(request.request.method).toBe('GET');
    request.flush(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
    expect(received).toHaveBeenCalledWith(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
  });

  it('preserves an empty HTTP 200 suspense summary without retrying', () => {
    const received = vi.fn();
    const failed = vi.fn();
    const url = '/opal-fines-service/suspense-accounts/22/suspense-items/001234/summary';
    service.getSuspenseItemSummary(22, '001234').subscribe({ next: received, error: failed });
    httpMock.expectOne(url).flush(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK);
    expect(received).toHaveBeenCalledExactlyOnceWith(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK);
    expect(failed).not.toHaveBeenCalled();
    httpMock.expectNone(url);
  });

  it('propagates a genuine suspense summary HTTP 404 failure', () => {
    const failed = vi.fn();
    service.getSuspenseItemSummary(22, '001234').subscribe({ error: failed });
    httpMock
      .expectOne('/opal-fines-service/suspense-accounts/22/suspense-items/001234/summary')
      .flush({}, { status: 404, statusText: 'Not Found' });
    expect(failed).toHaveBeenCalledWith(expect.objectContaining({ status: 404 }));
  });

  it('reuses a summary for the same BU/reference and separates different searches', () => {
    service.getSuspenseItemSummary(22, '001234').subscribe();
    httpMock
      .expectOne('/opal-fines-service/suspense-accounts/22/suspense-items/001234/summary')
      .flush(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
    const received = vi.fn();
    service.getSuspenseItemSummary(22, '001234').subscribe(received);
    httpMock.expectNone('/opal-fines-service/suspense-accounts/22/suspense-items/001234/summary');
    expect(received).toHaveBeenCalledWith(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
    service.getSuspenseItemSummary(11, '001234').subscribe();
    httpMock
      .expectOne('/opal-fines-service/suspense-accounts/11/suspense-items/001234/summary')
      .flush(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
    service.getSuspenseItemSummary(22, '5678').subscribe();
    httpMock
      .expectOne('/opal-fines-service/suspense-accounts/22/suspense-items/5678/summary')
      .flush(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
  });

  it('fetches a fresh summary after its cache is cleared', () => {
    const url = '/opal-fines-service/suspense-accounts/22/suspense-items/001234/summary';
    service.getSuspenseItemSummary(22, '001234').subscribe();
    httpMock.expectOne(url).flush(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
    service.clearCache('suspenseItemSummaryCache$');
    const received = vi.fn();
    const freshSummary = { ...OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK, balance: '42.00' };
    service.getSuspenseItemSummary(22, '001234').subscribe(received);
    httpMock.expectOne(url).flush(freshSummary);
    expect(received).toHaveBeenCalledWith(freshSummary);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should retry selected safe retrieval-only GET calls after transient timeout failures', () => {
    const next = vi.fn();
    const error = vi.fn();

    service.getBusinessUnits().subscribe({ next, error });

    const firstRequest = httpMock.expectOne(OPAL_FINES_PATHS.businessUnitRefData);
    expect(firstRequest.request.method).toBe('GET');
    firstRequest.flush({ message: 'timed out' }, { status: 504, statusText: 'Gateway Timeout' });

    const retryRequest = httpMock.expectOne(OPAL_FINES_PATHS.businessUnitRefData);
    expect(retryRequest.request.method).toBe('GET');
    retryRequest.flush(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK);

    expect(next).toHaveBeenCalledWith(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK);
    expect(error).not.toHaveBeenCalled();
  });

  describe('getAprs', () => {
    const url = '/opal-fines-service/defendant-accounts/77/alternate-payment-references';

    it('maps a bare array and preserves the quoted account ETag', () => {
      const result = vi.fn();
      service.getAprs(77).subscribe(result);
      const request = httpMock.expectOne(url);
      expect(request.request.method).toBe('GET');
      request.flush([], { headers: { ETag: '"7"' } });
      expect(result).toHaveBeenCalledWith({ references: [], version: '"7"' });
    });

    it('does not cache across entries or accounts', () => {
      const firstEntry = vi.fn();
      const secondEntry = vi.fn();
      const otherAccount = vi.fn();
      const originalReference: IOpalFinesApr = {
        alternate_payment_reference_id: 11,
        defendant_account_id: 77,
        relationship: 'APR',
        category: 'APR',
        business_unit_id: 1,
        apr_text: 'Original reference',
        created_at: '2026-06-01T12:00:00Z',
        updated_at: null,
      };
      const updatedReference = {
        ...originalReference,
        apr_text: 'Updated reference',
        updated_at: '2026-06-02T12:00:00Z',
      };
      const otherAccountReference = {
        ...originalReference,
        alternate_payment_reference_id: 12,
        defendant_account_id: 78,
        apr_text: 'Other account reference',
      };

      service.getAprs(77).subscribe(firstEntry);
      httpMock.expectOne(url).flush([originalReference], { headers: { ETag: '"7"' } });
      service.getAprs(77).subscribe(secondEntry);
      httpMock.expectOne(url).flush([updatedReference], { headers: { ETag: '"8"' } });
      service.getAprs(78).subscribe(otherAccount);
      httpMock.expectOne(url.replace('/77/', '/78/')).flush([otherAccountReference], { headers: { ETag: '"3"' } });

      expect(firstEntry).toHaveBeenCalledExactlyOnceWith({ references: [originalReference], version: '"7"' });
      expect(secondEntry).toHaveBeenCalledExactlyOnceWith({ references: [updatedReference], version: '"8"' });
      expect(otherAccount).toHaveBeenCalledExactlyOnceWith({ references: [otherAccountReference], version: '"3"' });
    });

    it('represents a missing response body as an empty reference list and preserves the account ETag', () => {
      const result = vi.fn();
      service.getAprs(77).subscribe(result);
      httpMock.expectOne(url).flush(null, { headers: { ETag: '"7"' } });
      expect(result).toHaveBeenCalledExactlyOnceWith({ references: [], version: '"7"' });
    });

    it('represents a missing ETag explicitly', () => {
      const result = vi.fn();
      service.getAprs(77).subscribe(result);
      httpMock.expectOne(url).flush([]);
      expect(result).toHaveBeenCalledWith({ references: [], version: null });
    });
  });

  it('should retry selected account detail reads after transient timeout failures', () => {
    const defendantAccountId = 456;
    const minorCreditorAccountId = 77;
    const majorCreditorAccountId = 10770000000085;

    service.getDefendantAccountHeadingData(defendantAccountId).subscribe();
    const firstHeadingRequest = httpMock.expectOne(
      `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/header-summary`,
    );
    expect(firstHeadingRequest.request.method).toBe('GET');
    firstHeadingRequest.flush({ message: 'timed out' }, { status: 504, statusText: 'Gateway Timeout' });

    const retriedHeadingRequest = httpMock.expectOne(
      `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/header-summary`,
    );
    retriedHeadingRequest.flush(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK);

    service.getMinorCreditorAccount(minorCreditorAccountId).subscribe();
    const firstMinorCreditorRequest = httpMock.expectOne(
      `${OPAL_FINES_PATHS.minorCreditorAccounts}/${minorCreditorAccountId}`,
    );
    expect(firstMinorCreditorRequest.request.method).toBe('GET');
    firstMinorCreditorRequest.flush({ message: 'timed out' }, { status: 504, statusText: 'Gateway Timeout' });

    const retriedMinorCreditorRequest = httpMock.expectOne(
      `${OPAL_FINES_PATHS.minorCreditorAccounts}/${minorCreditorAccountId}`,
    );
    retriedMinorCreditorRequest.flush(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_MOCK);

    service.getMajorCreditorAccountHeadingData(majorCreditorAccountId).subscribe();
    const firstMajorCreditorHeadingRequest = httpMock.expectOne(
      `${OPAL_FINES_PATHS.majorCreditorAccounts}/${majorCreditorAccountId}/header-summary`,
    );
    expect(firstMajorCreditorHeadingRequest.request.method).toBe('GET');
    firstMajorCreditorHeadingRequest.flush({ message: 'timed out' }, { status: 504, statusText: 'Gateway Timeout' });

    const retriedMajorCreditorHeadingRequest = httpMock.expectOne(
      `${OPAL_FINES_PATHS.majorCreditorAccounts}/${majorCreditorAccountId}/header-summary`,
    );
    retriedMajorCreditorHeadingRequest.flush(FINES_ACC_MAJOR_CREDITOR_DETAILS_HEADER_MOCK);

    service.getMajorCreditorAccountAtAGlance(majorCreditorAccountId).subscribe();
    const firstMajorCreditorAtAGlanceRequest = httpMock.expectOne(
      `${OPAL_FINES_PATHS.majorCreditorAccounts}/${majorCreditorAccountId}/at-a-glance`,
    );
    expect(firstMajorCreditorAtAGlanceRequest.request.method).toBe('GET');
    firstMajorCreditorAtAGlanceRequest.flush({ message: 'timed out' }, { status: 504, statusText: 'Gateway Timeout' });

    const retriedMajorCreditorAtAGlanceRequest = httpMock.expectOne(
      `${OPAL_FINES_PATHS.majorCreditorAccounts}/${majorCreditorAccountId}/at-a-glance`,
    );
    retriedMajorCreditorAtAGlanceRequest.flush(OPAL_FINES_ACCOUNT_MAJOR_CREDITOR_AT_A_GLANCE_MOCK);
  });

  it('should not retry POST search APIs after transient timeout failures', () => {
    const searchOffencesError = vi.fn();
    const defendantSearchError = vi.fn();
    const minorCreditorSearchError = vi.fn();

    service
      .searchOffences(structuredClone(OPAL_FINES_SEARCH_OFFENCES_PARAMS_MOCK))
      .subscribe({ error: searchOffencesError });
    const searchOffencesRequest = httpMock.expectOne(OPAL_FINES_PATHS.searchOffences);
    expect(searchOffencesRequest.request.method).toBe('POST');
    searchOffencesRequest.flush({ message: 'timed out' }, { status: 504, statusText: 'Gateway Timeout' });
    httpMock.expectNone(OPAL_FINES_PATHS.searchOffences);
    expect(searchOffencesError).toHaveBeenCalledTimes(1);

    service.getDefendantAccounts(OPAL_FINES_DEFENDANT_ACCOUNT_SEARCH_PARAMS_INDIVIDUAL_MOCK).subscribe({
      error: defendantSearchError,
    });
    const defendantSearchRequest = httpMock.expectOne(OPAL_FINES_PATHS.searchDefendantAccounts);
    expect(defendantSearchRequest.request.method).toBe('POST');
    defendantSearchRequest.flush({ message: 'timed out' }, { status: 504, statusText: 'Gateway Timeout' });
    httpMock.expectNone(OPAL_FINES_PATHS.searchDefendantAccounts);
    expect(defendantSearchError).toHaveBeenCalledTimes(1);

    service.getMinorCreditorAccounts(OPAL_FINES_CREDITOR_ACCOUNT_SEARCH_PARAMS_INDIVIDUAL_MOCK).subscribe({
      error: minorCreditorSearchError,
    });
    const minorCreditorSearchRequest = httpMock.expectOne(OPAL_FINES_PATHS.searchMinorCreditorAccounts);
    expect(minorCreditorSearchRequest.request.method).toBe('POST');
    minorCreditorSearchRequest.flush({ message: 'timed out' }, { status: 504, statusText: 'Gateway Timeout' });
    httpMock.expectNone(OPAL_FINES_PATHS.searchMinorCreditorAccounts);
    expect(minorCreditorSearchError).toHaveBeenCalledTimes(1);
  });

  describe('createApr', () => {
    const url = '/opal-fines-service/defendant-accounts/77/alternate-payment-references';

    it('creates the reference with its original text and account ETag, with no business unit header', () => {
      const result = vi.fn();
      const reference = { alternate_payment_reference_id: 11, apr_text: ' MiXeD-123 ' };
      service.createApr(77, { apr_text: ' MiXeD-123 ' }, '"7"').subscribe(result);
      const request = httpMock.expectOne(url);

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({ apr_text: ' MiXeD-123 ' });
      expect(request.request.headers.get('If-Match')).toBe('"7"');
      expect(request.request.headers.keys()).toEqual(['If-Match']);
      request.flush(reference, { status: 201, statusText: 'Created', headers: { ETag: '"8"' } });
      expect(result).toHaveBeenCalledWith({ reference, version: '"8"' });
    });

    it.each([409, 412, 500, 503])('does not retry a failed create request with status %s', (status) => {
      const error = vi.fn();
      service.createApr(77, { apr_text: 'Reference' }, '"7"').subscribe({ error });
      httpMock.expectOne(url).flush({ status }, { status, statusText: 'Failure' });

      expect(error).toHaveBeenCalledOnce();
      httpMock.expectNone(url);
    });
  });

  it('should not retry mutation calls after transient timeout failures', () => {
    const error = vi.fn();
    const businessUnitId = '61';

    service.addNote(OPAL_FINES_ADD_NOTE_PAYLOAD_MOCK, '1', businessUnitId).subscribe({ error });

    const request = httpMock.expectOne(OPAL_FINES_PATHS.notes);
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('If-Match')).toBe('1');
    expect(request.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);
    request.flush({ message: 'timed out' }, { status: 504, statusText: 'Gateway Timeout' });

    httpMock.expectNone(OPAL_FINES_PATHS.notes);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('should not retry versioned If-Match mutations after transient timeout failures', () => {
    const error = vi.fn();
    const body = buildReplaceRequest(FINES_MAC_PAYLOAD_ADD_ACCOUNT);
    const draftAccountId = 123;
    const version = '1';
    const apiUrl = `${OPAL_FINES_PATHS.draftAccounts}/${draftAccountId}`;

    service.putDraftAddAccountPayload(draftAccountId, body, version).subscribe({ error });

    const request = httpMock.expectOne(apiUrl);
    expect(request.request.method).toBe('PUT');
    expect(request.request.headers.get('If-Match')).toBe('1');
    request.flush({ message: 'timed out' }, { status: 504, statusText: 'Gateway Timeout' });

    httpMock.expectNone(apiUrl);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('should send a GET request to business unit ref data API', () => {
    const permission = 'ACCOUNT_ENQUIRY';
    const mockBusinessUnits = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.businessUnitRefData}?permission=${permission}`;

    service.getBusinessUnitsByPermission(permission).subscribe((response) => {
      expect(response).toEqual(mockBusinessUnits);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');

    req.flush(mockBusinessUnits);
  });

  it('should return cached response for the same business unit ref data search', () => {
    const permission = 'ACCOUNT_ENQUIRY';
    const mockBusinessUnits = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.businessUnitRefData}?permission=${permission}`;

    service.getBusinessUnitsByPermission(permission).subscribe((response) => {
      expect(response).toEqual(mockBusinessUnits);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');

    req.flush(mockBusinessUnits);

    // Make a second call to searchCourt with the same search body
    service.getBusinessUnitsByPermission(permission).subscribe((response) => {
      expect(response).toEqual(mockBusinessUnits);
    });

    // No new request should be made since the response is cached
    httpMock.expectNone(expectedUrl);
  });

  it('should send a GET request to business unit ref data API without permission when no arg is provided', () => {
    const mockBusinessUnits = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.businessUnitRefData}`;

    service.getBusinessUnits().subscribe((response) => {
      expect(response).toEqual(mockBusinessUnits);
    });

    const req = httpMock.expectOne((r) => r.url === expectedUrl && !r.params.has('permission'));
    expect(req.request.method).toBe('GET');

    req.flush(mockBusinessUnits);
  });

  it('should return cached response for the same ref data search when called without permission', () => {
    const mockBusinessUnits = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.businessUnitRefData}`;

    // First call populates the shared cache
    service.getBusinessUnits().subscribe((response) => {
      expect(response).toEqual(mockBusinessUnits);
    });
    const req = httpMock.expectOne((r) => r.url === expectedUrl && !r.params.has('permission'));
    expect(req.request.method).toBe('GET');
    req.flush(mockBusinessUnits);

    // Second call should hit the cache and not trigger a new request
    service.getBusinessUnits().subscribe((response) => {
      expect(response).toEqual(mockBusinessUnits);
    });
    httpMock.expectNone(expectedUrl);
  });

  it('should send a GET request to business unit outstanding auto payment count API', () => {
    const mockBusinessUnitCounts = OPAL_FINES_BUSINESS_UNIT_OUTSTANDING_AUTO_PAYMENT_COUNTS_MOCK;

    service.getBusinessUnitOutstandingAutoPaymentCounts().subscribe((response) => {
      expect(response).toEqual(mockBusinessUnitCounts);
    });

    const req = httpMock.expectOne(OPAL_FINES_PATHS.businessUnitOutstandingAutoPaymentCount);
    expect(req.request.method).toBe('GET');

    req.flush(mockBusinessUnitCounts);
  });

  it('should not cache business unit outstanding auto payment count responses', () => {
    const mockBusinessUnitCounts = OPAL_FINES_BUSINESS_UNIT_OUTSTANDING_AUTO_PAYMENT_COUNTS_MOCK;

    service.getBusinessUnitOutstandingAutoPaymentCounts().subscribe((response) => {
      expect(response).toEqual(mockBusinessUnitCounts);
    });

    const firstReq = httpMock.expectOne(OPAL_FINES_PATHS.businessUnitOutstandingAutoPaymentCount);
    expect(firstReq.request.method).toBe('GET');
    firstReq.flush(mockBusinessUnitCounts);

    service.getBusinessUnitOutstandingAutoPaymentCounts().subscribe((response) => {
      expect(response).toEqual(mockBusinessUnitCounts);
    });

    const secondReq = httpMock.expectOne(OPAL_FINES_PATHS.businessUnitOutstandingAutoPaymentCount);
    expect(secondReq.request.method).toBe('GET');
    secondReq.flush(mockBusinessUnitCounts);
  });

  it('loads payment method mappings from the mappings API', () => {
    const mappings = [{ code: 'NC', display_name: 'Notes and coins' }];
    const received = vi.fn();
    service.getMethodOfPaymentMappings().subscribe(received);

    const request = httpMock.expectOne('/opal-fines-service/mappings/method-of-payment');
    expect(request.request.method).toBe('GET');
    request.flush(mappings);
    expect(received).toHaveBeenCalledExactlyOnceWith(mappings);
  });

  describe('getSourceMappings', () => {
    it('shares concurrent requests and replays the response to later callers', () => {
      const first = vi.fn();
      const second = vi.fn();
      const later = vi.fn();
      service.getSourceMappings().subscribe(first);
      service.getSourceMappings().subscribe(second);
      const request = httpMock.expectOne('/opal-fines-service/mappings/source');
      expect(request.request.method).toBe('GET');
      request.flush(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
      service.getSourceMappings().subscribe(later);
      httpMock.expectNone('/opal-fines-service/mappings/source');
      for (const subscriber of [first, second, later]) {
        expect(subscriber).toHaveBeenCalledExactlyOnceWith(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
      }
    });

    it('retries a transient failure once and caches the successful response', () => {
      const received = vi.fn();
      const failed = vi.fn();
      service.getSourceMappings().subscribe({ next: received, error: failed });
      httpMock
        .expectOne(OPAL_FINES_PATHS.sourceMappings)
        .flush('Timed out', { status: 504, statusText: 'Gateway Timeout' });

      const retry = httpMock.expectOne(OPAL_FINES_PATHS.sourceMappings);
      expect(retry.request.method).toBe('GET');
      retry.flush(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
      expect(received).toHaveBeenCalledExactlyOnceWith(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
      expect(failed).not.toHaveBeenCalled();

      const later = vi.fn();
      service.getSourceMappings().subscribe(later);
      expect(later).toHaveBeenCalledExactlyOnceWith(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
      httpMock.expectNone(OPAL_FINES_PATHS.sourceMappings);
    });

    it('propagates an exhausted retry and allows a later subscriber to try again', () => {
      const received = vi.fn();
      const failed = vi.fn();
      service.getSourceMappings().subscribe({ next: received, error: failed });
      httpMock
        .expectOne(OPAL_FINES_PATHS.sourceMappings)
        .flush('Timed out', { status: 504, statusText: 'Gateway Timeout' });
      httpMock
        .expectOne(OPAL_FINES_PATHS.sourceMappings)
        .flush('Still unavailable', { status: 503, statusText: 'Service Unavailable' });

      expect(received).not.toHaveBeenCalled();
      expect(failed).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ status: 503 }));
      httpMock.expectNone(OPAL_FINES_PATHS.sourceMappings);

      service.getSourceMappings().subscribe(received);
      httpMock.expectOne(OPAL_FINES_PATHS.sourceMappings).flush(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
      expect(received).toHaveBeenCalledExactlyOnceWith(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
    });

    it('caches an empty mapping response', () => {
      service.getSourceMappings().subscribe();
      httpMock.expectOne(OPAL_FINES_PATHS.sourceMappings).flush([]);
      const received = vi.fn();
      service.getSourceMappings().subscribe(received);
      expect(received).toHaveBeenCalledWith([]);
      httpMock.expectNone(OPAL_FINES_PATHS.sourceMappings);
    });

    it('refreshes a cached empty source response when explicitly requested', () => {
      service.getSourceMappings().subscribe();
      httpMock.expectOne(OPAL_FINES_PATHS.sourceMappings).flush([]);

      const refreshed = vi.fn();
      service.getSourceMappings(true).subscribe(refreshed);
      httpMock.expectOne(OPAL_FINES_PATHS.sourceMappings).flush(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
      expect(refreshed).toHaveBeenCalledExactlyOnceWith(OPAL_FINES_SOURCE_MAPPINGS_MOCK);

      const later = vi.fn();
      service.getSourceMappings().subscribe(later);
      expect(later).toHaveBeenCalledExactlyOnceWith(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
      httpMock.expectNone(OPAL_FINES_PATHS.sourceMappings);
    });

    it('allows a new request after a failure', () => {
      const failed = vi.fn();
      service.getSourceMappings().subscribe({ error: failed });
      httpMock
        .expectOne(OPAL_FINES_PATHS.sourceMappings)
        .flush('Unavailable', { status: 400, statusText: 'Bad Request' });
      expect(failed).toHaveBeenCalledOnce();
      const received = vi.fn();
      service.getSourceMappings().subscribe(received);
      httpMock.expectOne(OPAL_FINES_PATHS.sourceMappings).flush(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
      expect(received).toHaveBeenCalledWith(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
    });

    it('clears the mapping with the session reference caches', () => {
      service.getSourceMappings().subscribe();
      httpMock.expectOne(OPAL_FINES_PATHS.sourceMappings).flush(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
      service.clearAllCaches();
      const received = vi.fn();
      service.getSourceMappings().subscribe(received);
      httpMock.expectOne(OPAL_FINES_PATHS.sourceMappings).flush([{ code: 'NEW', display_name: 'New provider' }]);
      expect(received).toHaveBeenCalledWith([{ code: 'NEW', display_name: 'New provider' }]);
    });
  });

  describe('allocateTills', () => {
    it.each([200, 202])('posts one batch and accepts a bodyless %i response', (status) => {
      const payload = {
        tills: [
          { till_id: 101, business_unit_id: 77 },
          { till_id: 102, business_unit_id: 78 },
        ],
      };
      const next = vi.fn();
      service.allocateTills(payload).subscribe(next);
      const request = httpMock.expectOne('/opal-fines-service/tills/allocate');
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual(payload);
      request.flush(null, { status, statusText: status === 202 ? 'Accepted' : 'OK' });
      expect(next).toHaveBeenCalledOnce();
    });

    it.each([400, 403, 409, 503])('propagates a failed mutation (%i) without retrying it', (status) => {
      const error = vi.fn();
      service.allocateTills({ tills: [{ till_id: 101, business_unit_id: 77 }] }).subscribe({ error });
      httpMock.expectOne(OPAL_FINES_PATHS.allocateTills).flush(null, { status, statusText: 'Rejected' });
      expect(error).toHaveBeenCalledOnce();
      httpMock.expectNone(OPAL_FINES_PATHS.allocateTills);
    });
  });
  describe('getTills', () => {
    it('requests eligible auto-payment tills with CSV filters and preserves the response', () => {
      const response = {
        tills: [
          {
            till_id: '9007199254740993',
            till_number: 7,
            amount: '123.45',
            business_unit_name: 'BU Alpha',
            processed_by: 'test.operator',
            errors: 0,
          },
        ],
      };
      const received = vi.fn();
      service
        .getTills({ statuses: ['Created', 'Failed'], auto_payments: true, business_unit_ids: [77, 65] })
        .subscribe(received);

      const req = httpMock.expectOne((request) => request.url === OPAL_FINES_PATHS.tills);
      expect(req.request.method).toBe('GET');
      expect(req.request.body).toBeNull();
      expect(req.request.params.getAll('statuses')).toEqual(['Created,Failed']);
      expect(req.request.params.getAll('business_unit_ids')).toEqual(['77,65']);
      expect(req.request.params.get('auto_payments')).toBe('true');
      req.flush(response);
      expect(received).toHaveBeenCalledWith(response);
    });

    it('includes an explicit false auto-payments filter and omits empty arrays', () => {
      service.getTills({ auto_payments: false, statuses: [], business_unit_ids: [] }).subscribe();
      const req = httpMock.expectOne((request) => request.url === OPAL_FINES_PATHS.tills);
      expect(req.request.params.keys()).toEqual(['auto_payments']);
      expect(req.request.params.get('auto_payments')).toBe('false');
      req.flush({ tills: [] });
    });

    it('omits absent filters and fetches fresh results on each call', () => {
      for (let call = 0; call < 2; call++) {
        const received = vi.fn();
        service.getTills({}).subscribe(received);
        const req = httpMock.expectOne(OPAL_FINES_PATHS.tills);
        expect(req.request.params.keys()).toEqual([]);
        req.flush({ tills: [] });
        expect(received).toHaveBeenCalledWith({ tills: [] });
      }
    });
  });

  describe('getInterfaceJobsSummary', () => {
    it('should send a GET request with comma-separated list filters and optional query parameters', () => {
      service
        .getInterfaceJobsSummary({
          business_unit_ids: [77, 65],
          statuses: ['CREATED', 'FAILED'],
          completed_date_from: '2026-08-20T00:00:00.000Z',
          completed_date_to: '2026-09-03T23:59:59.999Z',
          interface_name: 'payments_in',
        })
        .subscribe((response) => {
          expect(response).toEqual(INTERFACE_JOBS_SUMMARY_RESPONSE);
        });

      const req = httpMock.expectOne((request) => request.url === OPAL_FINES_PATHS.interfaceJobsSummary);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.getAll('business_unit_ids')).toEqual(['77,65']);
      expect(req.request.params.getAll('statuses')).toEqual(['CREATED,FAILED']);
      expect(req.request.params.get('completed_date_from')).toBe('2026-08-20T00:00:00.000Z');
      expect(req.request.params.get('completed_date_to')).toBe('2026-09-03T23:59:59.999Z');
      expect(req.request.params.get('interface_name')).toBe('payments_in');

      req.flush(INTERFACE_JOBS_SUMMARY_RESPONSE);
    });

    it('should omit empty optional filters and not cache responses', () => {
      const params = {
        business_unit_ids: [77],
        statuses: [],
        completed_date_from: null,
        completed_date_to: null,
        interface_name: null,
      };

      service.getInterfaceJobsSummary(params).subscribe((response) => {
        expect(response).toEqual(INTERFACE_JOBS_SUMMARY_RESPONSE);
      });

      const firstReq = httpMock.expectOne((request) => request.url === OPAL_FINES_PATHS.interfaceJobsSummary);
      expect(firstReq.request.method).toBe('GET');
      expect(firstReq.request.params.keys()).toEqual(['business_unit_ids']);
      expect(firstReq.request.params.get('business_unit_ids')).toBe('77');
      firstReq.flush(INTERFACE_JOBS_SUMMARY_RESPONSE);

      service.getInterfaceJobsSummary(params).subscribe((response) => {
        expect(response).toEqual(INTERFACE_JOBS_SUMMARY_RESPONSE);
      });

      const secondReq = httpMock.expectOne((request) => request.url === OPAL_FINES_PATHS.interfaceJobsSummary);
      expect(secondReq.request.method).toBe('GET');
      secondReq.flush(INTERFACE_JOBS_SUMMARY_RESPONSE);
    });

    it('should retry the GET request after a transient timeout failure', () => {
      const next = vi.fn();
      const error = vi.fn();

      service.getInterfaceJobsSummary({ business_unit_ids: [77] }).subscribe({ next, error });

      const firstReq = httpMock.expectOne((request) => request.url === OPAL_FINES_PATHS.interfaceJobsSummary);
      expect(firstReq.request.method).toBe('GET');
      firstReq.flush({ message: 'timed out' }, { status: 504, statusText: 'Gateway Timeout' });

      const retryReq = httpMock.expectOne((request) => request.url === OPAL_FINES_PATHS.interfaceJobsSummary);
      expect(retryReq.request.method).toBe('GET');
      retryReq.flush(INTERFACE_JOBS_SUMMARY_RESPONSE);

      expect(next).toHaveBeenCalledWith(INTERFACE_JOBS_SUMMARY_RESPONSE);
      expect(error).not.toHaveBeenCalled();
    });
  });

  describe('getTills', () => {
    it('should request created and failed manual tills using serialized query parameters', () => {
      const response = { tills: [] };

      service
        .getTills({ statuses: ['CREATED', 'FAILED'], auto_payments: false, business_unit_ids: [77, 88] })
        .subscribe((result) => {
          expect(result).toEqual(response);
        });

      const req = httpMock.expectOne((request) => request.url === OPAL_FINES_PATHS.tills);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.getAll('statuses')).toEqual(['CREATED,FAILED']);
      expect(req.request.params.get('auto_payments')).toBe('false');
      expect(req.request.params.get('business_unit_ids')).toBe('77,88');

      req.flush(response);
    });

    it('should omit filters when none are provided', () => {
      service.getTills({ statuses: [], business_unit_ids: [] }).subscribe();

      const req = httpMock.expectOne((request) => request.url === OPAL_FINES_PATHS.tills);
      expect(req.request.params.keys()).toEqual([]);

      req.flush({ tills: [] });
    });
  });

  it('should post selected interface jobs for asynchronous processing', () => {
    const payload = {
      interface_jobs: [
        {
          business_unit_id: 77,
          interface_job_id: 1001,
          override_inhibits: true,
        },
      ],
    };

    service.processInterfaceJobs(payload).subscribe();

    const req = httpMock.expectOne(OPAL_FINES_PATHS.processInterfaceJobs);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);

    req.flush(null);
  });

  it('should send a GET request to report metadata API and cache the response', () => {
    const reportId = 'operational_report_enforcement';
    const mockReport: IOpalFinesReport = {
      report_id: reportId,
      report_title: 'Operational reports (by enforcement)',
      can_manually_create: true,
    };
    const expectedUrl = `${OPAL_FINES_PATHS.reports}/${reportId}`;

    service.getReport(reportId).subscribe((response) => {
      expect(response).toEqual(mockReport);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(mockReport);

    service.getReport(reportId).subscribe((response) => {
      expect(response).toEqual(mockReport);
    });

    httpMock.expectNone(expectedUrl);
  });

  it('should send a GET request to report instances API with query params and not cache the response', () => {
    const mockResponse: IOpalFinesReportInstancesResponse = {
      report_instances: [],
      count: 0,
    };

    service
      .getReportInstances({
        report_id: 'operational_report_enforcement',
        from_date: '2026-06-02',
        to_date: '2026-06-08',
        user_id: 42,
        business_units: [1],
      })
      .subscribe((response) => {
        expect(response).toEqual(mockResponse);
      });

    const req = httpMock.expectOne((request) => request.url === OPAL_FINES_PATHS.reportInstances);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('report_id')).toBe('operational_report_enforcement');
    expect(req.request.params.get('from_date')).toBe('2026-06-02');
    expect(req.request.params.get('to_date')).toBe('2026-06-08');
    expect(req.request.params.get('user_id')).toBe('42');
    expect(req.request.params.getAll('business_units')).toEqual(['1']);
    req.flush(mockResponse);

    service.getReportInstances({}).subscribe((response) => {
      expect(response).toEqual(mockResponse);
    });

    const secondReq = httpMock.expectOne((request) => request.url === OPAL_FINES_PATHS.reportInstances);
    expect(secondReq.request.method).toBe('GET');
    secondReq.flush(mockResponse);
  });

  it('should request report instances for a user without adding a report id', () => {
    const mockResponse: IOpalFinesReportInstancesResponse = {
      report_instances: [],
      count: 0,
    };

    service.getReportInstances({ user_id: 12345678 }).subscribe((response) => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne((request) => request.url === OPAL_FINES_PATHS.reportInstances);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('user_id')).toBe('12345678');
    expect(req.request.params.has('report_id')).toBe(false);
    req.flush(mockResponse);
  });

  it('should send a GET request to court ref data API', () => {
    const businessUnit = 1;
    const mockCourts: IOpalFinesCourtRefData = OPAL_FINES_COURT_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.courtRefData}?business_unit=${businessUnit}`;

    service.getCourts(businessUnit).subscribe((response) => {
      expect(response).toEqual(mockCourts);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');

    req.flush(mockCourts);
  });

  it('should return cached response for the same court ref data search', () => {
    const businessUnit = 1;
    const mockCourts: IOpalFinesCourtRefData = OPAL_FINES_COURT_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.courtRefData}?business_unit=${businessUnit}`;

    service.getCourts(businessUnit).subscribe((response) => {
      expect(response).toEqual(mockCourts);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');

    req.flush(mockCourts);

    // Make a second call to searchCourt with the same search body
    service.getCourts(businessUnit).subscribe((response) => {
      expect(response).toEqual(mockCourts);
    });

    // No new request should be made since the response is cached
    httpMock.expectNone(expectedUrl);
  });

  it('should return the court name and code in a pretty format', () => {
    const court: IOpalFinesCourt = OPAL_FINES_COURT_REF_DATA_MOCK.refData[0];

    const result = service.getCourtPrettyName(court);

    expect(result).toEqual(`${court.name} (${court.court_code})`);
  });

  it('should send a GET request to local justice area ref data API', () => {
    const mockLocalJusticeArea: IOpalFinesLocalJusticeAreaRefData = OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.localJusticeAreaRefData}`;

    service.getLocalJusticeAreas().subscribe((response) => {
      expect(response).toEqual(mockLocalJusticeArea);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');

    req.flush(mockLocalJusticeArea);
  });

  it('should return cached response for the same local justice area ref data search', () => {
    const mockLocalJusticeArea: IOpalFinesLocalJusticeAreaRefData = OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.localJusticeAreaRefData}`;

    service.getLocalJusticeAreas().subscribe((response) => {
      expect(response).toEqual(mockLocalJusticeArea);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');

    req.flush(mockLocalJusticeArea);

    // Make a second call to searchCourt with the same search body
    service.getLocalJusticeAreas().subscribe((response) => {
      expect(response).toEqual(mockLocalJusticeArea);
    });

    // No new request should be made since the response is cached
    httpMock.expectNone(expectedUrl);
  });

  it('should send a GET request to local justice area ref data API with lja type filters', () => {
    const ljaTypes = ['Type1', 'Type2'];
    const mockLocalJusticeArea: IOpalFinesLocalJusticeAreaRefData = OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.localJusticeAreaRefData}?lja_type=${ljaTypes[0]}&lja_type=${ljaTypes[1]}`;

    service.getLocalJusticeAreas(ljaTypes).subscribe((response) => {
      expect(response).toEqual(mockLocalJusticeArea);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(mockLocalJusticeArea);
  });

  it('should return cached response for the same lja type filters regardless of order', () => {
    const initialLjaTypes = ['Type2', 'Type1'];
    const subsequentLjaTypes = ['Type1', 'Type2'];
    const mockLocalJusticeArea: IOpalFinesLocalJusticeAreaRefData = OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.localJusticeAreaRefData}?lja_type=${subsequentLjaTypes[0]}&lja_type=${subsequentLjaTypes[1]}`;

    service.getLocalJusticeAreas(initialLjaTypes).subscribe((response) => {
      expect(response).toEqual(mockLocalJusticeArea);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(mockLocalJusticeArea);

    service.getLocalJusticeAreas(subsequentLjaTypes).subscribe((response) => {
      expect(response).toEqual(mockLocalJusticeArea);
    });

    httpMock.expectNone(expectedUrl);
  });

  it('should return the local justice area name and code in a pretty format', () => {
    const localJusticeArea: IOpalFinesLocalJusticeArea = OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK.refData[0];

    const result = service.getLocalJusticeAreaPrettyName(localJusticeArea);

    expect(result).toEqual(`${localJusticeArea.name} (${localJusticeArea.lja_code})`);
  });

  it('should send a GET request to enforcers ref data API', () => {
    const mockEnforcers: IOpalFinesEnforcersRefData = {
      count: 1,
      refData: [OPAL_FINES_ENFORCER_MOCK],
    };
    const expectedUrl = `${OPAL_FINES_PATHS.enforcersRefData}`;

    service.getEnforcers().subscribe((response) => {
      expect(response).toEqual(mockEnforcers);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(mockEnforcers);
  });

  it('should return cached response for enforcers ref data', () => {
    const mockEnforcers: IOpalFinesEnforcersRefData = {
      count: 1,
      refData: [OPAL_FINES_ENFORCER_MOCK],
    };
    const expectedUrl = `${OPAL_FINES_PATHS.enforcersRefData}`;

    service.getEnforcers().subscribe((response) => {
      expect(response).toEqual(mockEnforcers);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(mockEnforcers);

    service.getEnforcers().subscribe((response) => {
      expect(response).toEqual(mockEnforcers);
    });

    httpMock.expectNone(expectedUrl);
  });

  it('should return the enforcer name and code in a pretty format', () => {
    const enforcer: IOpalFinesEnforcer = OPAL_FINES_ENFORCER_MOCK;

    const result = service.getEnforcerPrettyName(enforcer);

    expect(result).toEqual(`${enforcer.name} (${enforcer.enforcer_code})`);
  });

  it('should send a GET request to central funds API for a business unit', () => {
    const businessUnitId = 77;
    const expectedUrl = `${OPAL_FINES_PATHS.centralFunds}/${businessUnitId}`;

    service.getCentralFund(businessUnitId).subscribe((response) => {
      expect(response).toEqual(OPAL_FINES_CENTRAL_FUND_RESPONSE_MOCK);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(OPAL_FINES_CENTRAL_FUND_RESPONSE_MOCK);
  });

  it('should return the item value for a given configuration item name', () => {
    const businessUnit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0];
    const expectedValue = 'Item1';

    const result = service.getConfigurationItemValue(businessUnit, expectedValue);

    expect(result).toEqual(expectedValue);
  });

  it('should return null if the configuration item name is not found', () => {
    const businessUnit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[1];
    const itemName = 'Item0';

    const result = service.getConfigurationItemValue(businessUnit, itemName);

    expect(result).toBeNull();
  });

  it('should return the item value for a given configuration item name on non-snake-case business unit', () => {
    const businessUnit = OPAL_FINES_BUSINESS_UNIT_NON_SNAKE_CASE_MOCK;
    const itemName = 'Item1';

    const result = service.getConfigurationItemValue(businessUnit, itemName);

    expect(result).toEqual('Item1');
  });

  it('should return null for non-snake-case business unit when item exists but itemValue is null', () => {
    const businessUnit = structuredClone(OPAL_FINES_BUSINESS_UNIT_NON_SNAKE_CASE_MOCK);
    businessUnit.configurationItems = [
      {
        itemName: 'Item1',
        itemValue: null,
        itemValues: [],
      },
    ];

    const result = service.getConfigurationItemValue(businessUnit, 'Item1');

    expect(result).toBeNull();
  });

  it('should send a GET request to results ref data API', () => {
    const resultIds = ['1', '2', '3'];
    const expectedResponse: IOpalFinesResultsRefData = OPAL_FINES_RESULTS_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.resultsRefData}?result_ids=${resultIds[0]}&result_ids=${resultIds[1]}&result_ids=${resultIds[2]}`;

    service.getResults(resultIds).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(expectedResponse);
  });

  it('should return cached response for the same result ids', () => {
    const resultIds = ['1', '2', '3'];
    const expectedResponse: IOpalFinesResultsRefData = OPAL_FINES_RESULTS_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.resultsRefData}?result_ids=${resultIds[0]}&result_ids=${resultIds[1]}&result_ids=${resultIds[2]}`;

    service.getResults(resultIds).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(expectedResponse);

    service.getResults(resultIds).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    httpMock.expectNone(expectedUrl);
  });

  it('should issue a new request when result ids differ', () => {
    const firstResultIds = ['1', '2', '3'];
    const secondResultIds = ['4', '5'];
    const firstUrl = `${OPAL_FINES_PATHS.resultsRefData}?result_ids=${firstResultIds[0]}&result_ids=${firstResultIds[1]}&result_ids=${firstResultIds[2]}`;
    const secondUrl = `${OPAL_FINES_PATHS.resultsRefData}?result_ids=${secondResultIds[0]}&result_ids=${secondResultIds[1]}`;

    service.getResults(firstResultIds).subscribe((response) => {
      expect(response).toEqual(OPAL_FINES_RESULTS_REF_DATA_MOCK);
    });
    const firstReq = httpMock.expectOne(firstUrl);
    expect(firstReq.request.method).toBe('GET');
    firstReq.flush(OPAL_FINES_RESULTS_REF_DATA_MOCK);

    service.getResults(secondResultIds).subscribe((response) => {
      expect(response).toEqual(OPAL_FINES_RESULTS_REF_DATA_MOCK);
    });
    const secondReq = httpMock.expectOne(secondUrl);
    expect(secondReq.request.method).toBe('GET');
    secondReq.flush(OPAL_FINES_RESULTS_REF_DATA_MOCK);
  });

  it('should cache results requests independently by params', () => {
    const params = { enforcement: true, enforcement_override: false };
    const expectedUrl = `${OPAL_FINES_PATHS.resultsRefData}?enforcement=true&enforcement_override=false`;

    service.getResults([], params).subscribe((response) => {
      expect(response).toEqual(OPAL_FINES_RESULTS_REF_DATA_MOCK);
    });

    httpMock.expectOne(expectedUrl).flush(OPAL_FINES_RESULTS_REF_DATA_MOCK);

    service.getResults([], params).subscribe((response) => {
      expect(response).toEqual(OPAL_FINES_RESULTS_REF_DATA_MOCK);
    });

    httpMock.expectNone(expectedUrl);
  });

  it('should send a GET request/{id} to results ref data API', () => {
    const resultId = '1';
    const expectedResponse: IOpalFinesResultRefData = OPAL_FINES_RESULT_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.resultsRefData}/${resultId}`;

    service.getResult(resultId).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(expectedResponse);
  });

  it('should return cached response for the same result id', () => {
    const resultId = '1';
    const expectedResponse: IOpalFinesResultRefData = OPAL_FINES_RESULT_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.resultsRefData}/${resultId}`;

    service.getResult(resultId).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(expectedResponse);

    service.getResult(resultId).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    httpMock.expectNone(expectedUrl);
  });

  it('should clear cached response for the same result id when refresh is true', () => {
    const resultId = '1';
    const expectedResponse: IOpalFinesResultRefData = OPAL_FINES_RESULT_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.resultsRefData}/${resultId}`;

    // Populate cache
    service.getResult(resultId).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(expectedResponse);

    // Verify cache is working - second call without refresh should not trigger new request
    service.getResult(resultId).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });
    httpMock.expectNone(expectedUrl);

    // Third call with refresh=true should clear cache and make new request
    service.getResult(resultId, true).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req2 = httpMock.expectOne(expectedUrl);
    expect(req2.request.method).toBe('GET');
    req2.flush(expectedResponse);
  });

  it('caches result variants independently and refreshes and clears them by result ID', () => {
    const resultId = 'COLLO';
    const baseUrl = `${OPAL_FINES_PATHS.resultsRefData}/${resultId}`;
    const welshUrl = `${baseUrl}?include_welsh=true`;
    const base = OPAL_FINES_RESULT_REF_DATA_MOCK;
    const welsh = { ...base, result_parameters: '[{"name":"cy_reason"}]' };

    const baseRequest$ = service.getResult(resultId);
    const welshRequest$ = service.getResult(resultId, false, { includeWelsh: true });
    baseRequest$.subscribe((data) => expect(data).toEqual(base));
    welshRequest$.subscribe((data) => expect(data).toEqual(welsh));
    httpMock.expectOne(baseUrl).flush(base);
    httpMock.expectOne(welshUrl).flush(welsh);
    expect(service.getResult(resultId, false, { includeWelsh: false })).toBe(baseRequest$);
    expect(service.getResult(resultId, false, { includeWelsh: true })).toBe(welshRequest$);

    service.getResult(resultId, true, { includeWelsh: true }).subscribe();
    httpMock.expectOne(welshUrl).flush(welsh);
    service.getResult(resultId).subscribe();
    httpMock.expectOne(baseUrl).flush(base);

    service.clearCache('resultCache$', resultId);
    service.getResult(resultId, false, { includeWelsh: true }).subscribe();
    service.getResult(resultId).subscribe();
    httpMock.expectOne(welshUrl).flush(welsh);
    httpMock.expectOne(baseUrl).flush(base);

    service.clearAllCaches();
    service.getResult(resultId, false, { includeWelsh: true }).subscribe();
    httpMock.expectOne(welshUrl).flush(welsh);
  });

  it('should return the result name and code in a pretty format', () => {
    const result: IOpalFinesResults = OPAL_FINES_RESULTS_REF_DATA_MOCK.refData[0];

    const prettyName = service.getResultPrettyName(result);

    expect(prettyName).toEqual(`${result.result_title} (${result.result_id})`);
  });

  it('should send a GET request to offences ref data API', () => {
    const refData = OPAL_FINES_OFFENCES_REF_DATA_MOCK.refData[0];
    const expectedResponse: IOpalFinesOffencesRefData = {
      count: 1,
      refData: [refData],
    };
    const expectedUrl = `${OPAL_FINES_PATHS.offencesRefData}?q=${refData.cjs_code}`;

    service.getOffenceByCjsCode(refData.cjs_code).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(expectedResponse);
  });

  it('should retry the offence code request after an error for the same code', () => {
    const refData = OPAL_FINES_OFFENCES_REF_DATA_MOCK.refData[0];
    const expectedResponse: IOpalFinesOffencesRefData = {
      count: 1,
      refData: [refData],
    };
    const expectedUrl = `${OPAL_FINES_PATHS.offencesRefData}?q=${refData.cjs_code}`;
    const firstError = vi.fn();
    const secondNext = vi.fn();

    service.getOffenceByCjsCode(refData.cjs_code).subscribe({
      error: firstError,
    });

    const firstReq = httpMock.expectOne(expectedUrl);
    expect(firstReq.request.method).toBe('GET');
    firstReq.flush({ message: 'request failed' }, { status: 500, statusText: 'Server Error' });

    expect(firstError).toHaveBeenCalledTimes(1);

    service.getOffenceByCjsCode(refData.cjs_code).subscribe({
      next: secondNext,
    });

    const secondReq = httpMock.expectOne(expectedUrl);
    expect(secondReq.request.method).toBe('GET');
    secondReq.flush(expectedResponse);

    expect(secondNext).toHaveBeenCalledWith(expectedResponse);
  });

  it('should send a GET request to major creditor ref data API', () => {
    const businessUnit = 1;
    const mockMajorCreditor: IOpalFinesMajorCreditorRefData = OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.majorCreditorRefData}?businessUnit=${businessUnit}`;

    service.getMajorCreditors(businessUnit).subscribe((response) => {
      expect(response).toEqual(mockMajorCreditor);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');

    req.flush(mockMajorCreditor);
  });

  it('should return cached response for the same major creditor ref data search', () => {
    const businessUnit = 1;
    const mockMajorCreditor: IOpalFinesMajorCreditorRefData = OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK;
    const expectedUrl = `${OPAL_FINES_PATHS.majorCreditorRefData}?businessUnit=${businessUnit}`;

    service.getMajorCreditors(businessUnit).subscribe((response) => {
      expect(response).toEqual(mockMajorCreditor);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');

    req.flush(mockMajorCreditor);

    // Make a second call to major creditor with the same search body
    service.getMajorCreditors(businessUnit).subscribe((response) => {
      expect(response).toEqual(mockMajorCreditor);
    });

    // No new request should be made since the response is cached
    httpMock.expectNone(expectedUrl);
  });

  it('should return the major creditor name and code in a pretty format', () => {
    const majorCreditor: IOpalFinesMajorCreditor = OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK.refData[0];

    const result = service.getMajorCreditorPrettyName(majorCreditor);

    expect(result).toEqual(`${majorCreditor.name} (${majorCreditor.major_creditor_code})`);
  });

  it('should return only the major creditor name when no code is present', () => {
    const majorCreditor: IOpalFinesMajorCreditor = {
      ...OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK.refData[0],
      major_creditor_code: null,
      name: 'Central Funds',
    };

    const result = service.getMajorCreditorPrettyName(majorCreditor);

    expect(result).toEqual('Central Funds');
  });

  it('should return an empty major creditor name when neither a name nor code is present', () => {
    const majorCreditor: IOpalFinesMajorCreditor = {
      ...OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK.refData[0],
      major_creditor_code: null,
      name: null,
    };

    expect(service.getMajorCreditorPrettyName(majorCreditor)).toBe('');
  });

  it('should POST the fines mac payload', () => {
    const body = buildAddRequest(FINES_MAC_PAYLOAD_ADD_ACCOUNT);

    const apiUrl = OPAL_FINES_PATHS.draftAccounts;

    service.postDraftAddAccountPayload(body).subscribe((response) => {
      expect(response).toEqual(OPAL_FINES_DRAFT_ADD_ACCOUNT_PAYLOAD_MOCK);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    expect(Object.keys(req.request.body)).toEqual([
      'business_unit_id',
      'account',
      'account_type',
      'account_status',
      'status_message',
      'source',
    ]);

    req.flush(OPAL_FINES_DRAFT_ADD_ACCOUNT_PAYLOAD_MOCK);
  });

  it('should send a GET request to draft accounts API with correct query parameters and use cache on repeated call', () => {
    const filters = OPAL_FINES_DRAFT_ACCOUNT_PARAMS_MOCK;
    const expectedResponse = OPAL_FINES_DRAFT_ACCOUNTS_MOCK;

    service.getDraftAccounts(filters).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne((request) => {
      const url = request.urlWithParams;
      return (
        url.includes(OPAL_FINES_PATHS.draftAccounts) &&
        url.includes(`business_unit=${filters.businessUnitIds![0]}`) &&
        url.includes(`business_unit=${filters.businessUnitIds![1]}`) &&
        url.includes(`status=${filters.statuses![0]}`) &&
        url.includes(`status=${filters.statuses![1]}`) &&
        url.includes(`submitted_by=${filters.submittedBy![0]}`) &&
        url.includes(`submitted_by=${filters.submittedBy![1]}`) &&
        url.includes(`not_submitted_by=${filters.notSubmittedBy![0]}`) &&
        url.includes(`not_submitted_by=${filters.notSubmittedBy![1]}`)
      );
    });

    expect(req.request.method).toBe('GET');
    expect(req.request.params.getAll('business_unit')).toEqual(['1', '2']);
    expect(req.request.params.getAll('status')).toEqual(['Submitted', 'Resubmitted']);
    expect(req.request.params.getAll('submitted_by')).toEqual(['user1', 'user2']);
    expect(req.request.params.getAll('not_submitted_by')).toEqual(['user3', 'user4']);

    req.flush(expectedResponse);

    // Second call should hit the cache and not trigger a new request
    service.getDraftAccounts(filters).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    httpMock.expectNone(OPAL_FINES_PATHS.draftAccounts);
  });

  it('should clear the draft accounts cache', () => {
    const filters = OPAL_FINES_DRAFT_ACCOUNT_PARAMS_MOCK;

    // Prime the cache
    service.getDraftAccounts(filters).subscribe();
    const req = httpMock.expectOne((req) => req.url.startsWith(OPAL_FINES_PATHS.draftAccounts));
    req.flush(OPAL_FINES_DRAFT_ACCOUNTS_MOCK);

    // Confirm cache is used
    service.getDraftAccounts(filters).subscribe();
    httpMock.expectNone(OPAL_FINES_PATHS.draftAccounts);

    // Clear the cache
    service.clearCache('draftAccountsCache$');

    // After clearing, a new request should be made and return correct data
    service.getDraftAccounts(filters).subscribe((response) => {
      expect(response).toEqual(OPAL_FINES_DRAFT_ACCOUNTS_MOCK);
    });
    const newReq = httpMock.expectOne((req) => req.url.startsWith(OPAL_FINES_PATHS.draftAccounts));
    expect(newReq.request.method).toBe('GET');
    newReq.flush(OPAL_FINES_DRAFT_ACCOUNTS_MOCK);
  });

  it('should GET the draft account by id', () => {
    const draftAccountId = 123;
    const apiUrl = `${OPAL_FINES_PATHS.draftAccounts}/${draftAccountId}`;

    service.getDraftAccountById(draftAccountId).subscribe((draftAccount) => {
      expect(draftAccount).toEqual({ ...FINES_MAC_PAYLOAD_ADD_ACCOUNT, version: null });
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(FINES_MAC_PAYLOAD_ADD_ACCOUNT);
  });

  it('should GET the business unit by id', () => {
    const businessUnitId = 123;
    const apiUrl = `${OPAL_FINES_PATHS.businessUnitRefData}/${businessUnitId}`;

    service.getBusinessUnitById(businessUnitId).subscribe((businessUnit) => {
      expect(businessUnit).toEqual(OPAL_FINES_BUSINESS_UNIT_NON_SNAKE_CASE_MOCK);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(OPAL_FINES_BUSINESS_UNIT_NON_SNAKE_CASE_MOCK);
  });

  it('should GET the offence by id', () => {
    const offenceId = 123;
    const apiUrl = `${OPAL_FINES_PATHS.offencesRefData}/${offenceId}`;

    service.getOffenceById(offenceId).subscribe((offence) => {
      expect(offence).toEqual(OPAL_FINES_OFFENCE_DATA_NON_SNAKE_CASE_MOCK);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(OPAL_FINES_OFFENCE_DATA_NON_SNAKE_CASE_MOCK);
  });

  it('should send a PUT request to update the draft account payload', () => {
    const body = buildReplaceRequest(FINES_MAC_PAYLOAD_ADD_ACCOUNT);
    const draftAccountId = 123;
    const version = FINES_MAC_PAYLOAD_ADD_ACCOUNT.version!;
    const apiUrl = `${OPAL_FINES_PATHS.draftAccounts}/${draftAccountId}`;

    service.putDraftAddAccountPayload(draftAccountId, body, version).subscribe((response) => {
      expect(response).toEqual(FINES_MAC_PAYLOAD_ADD_ACCOUNT);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    expect(req.request.headers.get('If-Match')).toBe(version);
    expect(Object.keys(req.request.body)).toEqual(['business_unit_id', 'account', 'account_type', 'account_status']);

    req.flush(FINES_MAC_PAYLOAD_ADD_ACCOUNT);
  });

  it('should send a PATCH request to update the draft account', () => {
    const draftAccountId = 1;
    const body = OPAL_FINES_DRAFT_ACCOUNTS_PATCH_PAYLOAD_MOCK;
    const apiUrl = `${OPAL_FINES_PATHS.draftAccounts}/${draftAccountId}`;

    const version = '1';
    service.patchDraftAccountPayload(draftAccountId, body, version).subscribe((response) => {
      expect(response).toEqual(FINES_MAC_PAYLOAD_ADD_ACCOUNT);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(body);
    expect(req.request.headers.get('If-Match')).toBe(version);
    expect(Object.keys(req.request.body)).toEqual(['account_status', 'business_unit_id', 'reason_text']);

    req.flush(FINES_MAC_PAYLOAD_ADD_ACCOUNT);
  });

  it('should send a POST request to search offences API with correct body', () => {
    const filters = OPAL_FINES_SEARCH_OFFENCES_PARAMS_MOCK;
    const expectedResponse = OPAL_FINES_SEARCH_OFFENCES_MOCK;
    const apiUrl = `${OPAL_FINES_PATHS.searchOffences}`;

    service.searchOffences(filters).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(filters);

    req.flush(expectedResponse);
  });

  it('should handle errors when search offences API fails', () => {
    const filters = OPAL_FINES_SEARCH_OFFENCES_PARAMS_MOCK;
    const apiUrl = `${OPAL_FINES_PATHS.searchOffences}`;
    const errorMessage = 'Failed to search offences';

    service.searchOffences(filters).subscribe({
      next: () => {
        throw new Error('Expected an error, but got a response');
      },
      error: (error) => {
        expect(error).toBeTruthy();
        expect(error.status).toBe(500);
        expect(error.statusText).toBe(errorMessage);
      },
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');

    req.flush({ message: errorMessage }, { status: 500, statusText: errorMessage });
  });

  it('should generate a consistent cache key for undefined or empty filter params', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const key1 = (service as any).generateDraftAccountsCacheKey({});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const key2 = (service as any).generateDraftAccountsCacheKey({
      businessUnitIds: [],
      statuses: [],
      submittedBy: [],
      notSubmittedBy: [],
    });

    expect(key1).toBe(key2);
    expect(typeof key1).toBe('string');
    expect(() => JSON.parse(key1)).not.toThrow();
  });

  it('should send a PATCH request to update the draft account payload', () => {
    const accountId = 456;
    const body = OPAL_FINES_PATCH_DELETE_ACCOUNT_PAYLOAD_MOCK;
    const expectedResponse = FINES_MAC_PAYLOAD_ADD_ACCOUNT;
    const apiUrl = `${OPAL_FINES_PATHS.draftAccounts}/${accountId}`;

    const version = '1';
    service.patchDraftAccountPayload(accountId, body, version).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(body);
    expect(req.request.headers.get('If-Match')).toBe(version);
    expect(Object.keys(req.request.body)).toEqual(['account_status', 'business_unit_id', 'reason_text']);

    req.flush(expectedResponse);
  });

  it('should getProsecutors', () => {
    const businessUnitId = 1;
    const expectedResponse = OPAL_FINES_PROSECUTOR_REF_DATA_MOCK;
    const apiUrl = `${OPAL_FINES_PATHS.prosecutorRefData}?business_unit=${businessUnitId}`;

    service.getProsecutors(businessUnitId).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(expectedResponse);
  });

  it('should return cached prosecutors for the same business unit', () => {
    const businessUnitId = 1;
    const apiUrl = `${OPAL_FINES_PATHS.prosecutorRefData}?business_unit=${businessUnitId}`;

    service.getProsecutors(businessUnitId).subscribe();

    const req = httpMock.expectOne(apiUrl);
    req.flush(OPAL_FINES_PROSECUTOR_REF_DATA_MOCK);

    service.getProsecutors(businessUnitId).subscribe((response) => {
      expect(response).toEqual(OPAL_FINES_PROSECUTOR_REF_DATA_MOCK);
    });

    httpMock.expectNone(apiUrl);
  });

  it('should get prosecutorPrettyName', () => {
    const prosecutor = OPAL_FINES_PROSECUTOR_REF_DATA_MOCK.ref_data[0];
    const expectedPrettyName = `${prosecutor.name} (${prosecutor.prosecutor_code})`;

    const result = service.getProsecutorPrettyName(prosecutor);

    expect(result).toEqual(expectedPrettyName);
  });

  it.each(['001X', '0998'])('should retrieve and display prosecutor code %s without an ID', (code) => {
    TestBed.inject(GlobalStore).setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: false });
    const prosecutor: IOpalFinesProsecutor = {
      ...OPAL_FINES_PROSECUTOR_REF_DATA_MOCK.ref_data[0],
      prosecutor_code: code,
    };
    delete prosecutor.prosecutor_id;
    const response = { count: 1, ref_data: [prosecutor] };
    let received: IOpalFinesProsecutor | undefined;

    service.getProsecutors(77).subscribe((result) => {
      received = result.ref_data[0];
    });
    const request = httpMock.expectOne(`${OPAL_FINES_PATHS.prosecutorRefData}?business_unit=77`);
    expect(request.request.method).toBe('GET');
    request.flush(response);

    expect(received).toEqual(prosecutor);
    expect(received).not.toHaveProperty('prosecutor_id');
    expect(service.getProsecutorPrettyName(received!)).toBe(`Central ticket office (${code})`);
  });

  it('should display an ID-only Legacy prosecutor without an undefined code', () => {
    TestBed.inject(GlobalStore).setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: true });
    const prosecutor: IOpalFinesProsecutor = { ...OPAL_FINES_PROSECUTOR_REF_DATA_MOCK.ref_data[0] };
    delete prosecutor.prosecutor_code;

    expect(service.getProsecutorPrettyName(prosecutor)).toBe('Central ticket office (1865)');
  });

  it('should cache prosecutors independently for each application mode and business unit', () => {
    const globalStore = TestBed.inject(GlobalStore);
    const legacyProsecutor: IOpalFinesProsecutor = { ...OPAL_FINES_PROSECUTOR_REF_DATA_MOCK.ref_data[0] };
    delete legacyProsecutor.prosecutor_code;
    const opalProsecutor: IOpalFinesProsecutor = {
      ...OPAL_FINES_PROSECUTOR_REF_DATA_MOCK.ref_data[0],
      prosecutor_code: '0998',
    };
    delete opalProsecutor.prosecutor_id;
    const responses = {
      legacy: { count: 1, ref_data: [legacyProsecutor] },
      opal: { count: 1, ref_data: [opalProsecutor] },
    };

    for (const appMode of ['legacy', 'opal'] as const) {
      globalStore.setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: appMode === 'legacy' });
      for (const businessUnitId of [77, 78]) {
        const received = vi.fn();
        service.getProsecutors(businessUnitId).subscribe(received);
        const request = httpMock.expectOne(`${OPAL_FINES_PATHS.prosecutorRefData}?business_unit=${businessUnitId}`);
        expect(request.request.method).toBe('GET');
        request.flush(responses[appMode]);
        expect(received).toHaveBeenCalledWith(responses[appMode]);
      }
    }

    for (const appMode of ['opal', 'legacy'] as const) {
      globalStore.setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: appMode === 'legacy' });
      for (const businessUnitId of [77, 78]) {
        const received = vi.fn();
        service.getProsecutors(businessUnitId).subscribe(received);
        httpMock.expectNone(`${OPAL_FINES_PATHS.prosecutorRefData}?business_unit=${businessUnitId}`);
        expect(received).toHaveBeenCalledWith(responses[appMode]);
      }
    }
  });

  it.each([undefined, null, false, '', 'true', 'legacy', 'opal', 'unexpected'])(
    'should reuse the Opal prosecutor cache when is-legacy-mode is %s',
    (isLegacyMode) => {
      const globalStore = TestBed.inject(GlobalStore);
      const prosecutor: IOpalFinesProsecutor = { ...OPAL_FINES_PROSECUTOR_REF_DATA_MOCK.ref_data[0] };
      delete prosecutor.prosecutor_id;
      const response = { count: 1, ref_data: [prosecutor] };
      const apiUrl = `${OPAL_FINES_PATHS.prosecutorRefData}?business_unit=77`;
      globalStore.setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: false });
      service.getProsecutors(77).subscribe();
      httpMock.expectOne(apiUrl).flush(response);
      globalStore.setFeatureFlags(isLegacyMode === undefined ? {} : { [IS_LEGACY_MODE_FEATURE_FLAG]: isLegacyMode });
      const received = vi.fn();

      service.getProsecutors(77).subscribe(received);

      httpMock.expectNone(apiUrl);
      expect(received).toHaveBeenCalledWith(response);
    },
  );

  it.each([
    { caseName: 'quoted ETag header', headerName: 'ETag', headerValue: '"123"', expectedVersion: '"123"' },
    { caseName: 'unquoted Etag header', headerName: 'Etag', headerValue: '456', expectedVersion: '456' },
    {
      caseName: 'ETag header with multiple quotes',
      headerName: 'ETag',
      headerValue: '""789""',
      expectedVersion: '""789""',
    },
  ] as const)('should return the numeric value for a $caseName', ({ headerName, headerValue, expectedVersion }) => {
    const headers = mockHeaders((name) => (name === headerName ? headerValue : null));
    expect(service['extractEtagVersion'](headers)).toBe(expectedVersion);
  });

  it('should return null if ETag header is not present', () => {
    const headers = mockHeaders(() => null);
    expect(service['extractEtagVersion'](headers)).toBeNull();
  });

  it('should prefer ETag over Etag if both are present', () => {
    const headers = mockHeaders((name) => {
      if (name === 'ETag') return '"321"';
      if (name === 'Etag') return '"999"';
      return null;
    });
    expect(service['extractEtagVersion'](headers)).toBe('"321"');
  });

  it('should return headers object with If-Match when version is a positive number', () => {
    const result = service['buildIfMatchHeader']('5');
    expect(result).toEqual({ headers: { 'If-Match': '5' } });
  });

  it('should return headers object with If-Match when version is zero', () => {
    const result = service['buildIfMatchHeader']('0');
    expect(result).toEqual({ headers: { 'If-Match': '0' } });
  });

  it('should return empty object when version is undefined', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = service['buildIfMatchHeader'](undefined as any);
    expect(result).toEqual({});
  });

  it('should return empty object when version is null', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = service['buildIfMatchHeader'](null as any);
    expect(result).toEqual({});
  });

  it.each([456, '9007199254740993'])('resolves the master of account %s without caching the response', (accountId) => {
    const response = { defendant_account_id: '9007199254740994' };
    for (let request = 0; request < 2; request++) {
      service.getDefendantAccountMaster(accountId).subscribe((master) => expect(master).toEqual(response));
      const req = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/master`);
      expect(req.request.method).toBe('GET');
      req.flush(response);
    }
  });

  it.each([456, '9007199254740993'])('should getDefendantAccountHeader for account %s', (accountId) => {
    const expectedResponse = FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/header-summary`;

    service.getDefendantAccountHeadingData(accountId).subscribe((response) => {
      response.version = FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.version;
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(expectedResponse);
  });

  it('accepts the explicit current-account flag and preserves the heading version', () => {
    const accountId = 77;
    const onHeading = vi.fn((header) => {
      expect(header.allow_writeoffs).toBe(true);
      expect(header.version).toBe('"7"');
    });

    service.getDefendantAccountHeadingData(accountId).subscribe(onHeading);
    const request = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/header-summary`);
    request.flush({ ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK, allow_writeoffs: true }, { headers: { ETag: '"7"' } });

    expect(onHeading).toHaveBeenCalledOnce();
  });

  it.each([77, '9007199254740993'])('should getDefendantAccountAtAGlance data for account %s', (account_id) => {
    const expectedResponse = {
      ...OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK,
      account_status_code: 'L',
      account_balance: 0,
    };
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/at-a-glance`;

    service.getDefendantAccountAtAGlance(account_id).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(expectedResponse);
  });

  it('should return cached defendant account at a glance data on repeated calls', () => {
    const account_id = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/at-a-glance`;

    service.getDefendantAccountAtAGlance(account_id).subscribe();

    const req = httpMock.expectOne(apiUrl);
    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK);

    service.getDefendantAccountAtAGlance(account_id).subscribe((response) => {
      expect(response).toEqual(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK);
    });

    httpMock.expectNone(apiUrl);
  });

  it('should cancel an unobserved at-a-glance request and fetch again on a later subscription', () => {
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/77/at-a-glance`;
    const atAGlance = service.getDefendantAccountAtAGlance(77);
    const firstSubscription = atAGlance.subscribe();
    const secondSubscription = atAGlance.subscribe();
    const pendingRequest = httpMock.expectOne(apiUrl);

    firstSubscription.unsubscribe();
    expect(pendingRequest.cancelled).toBe(false);

    secondSubscription.unsubscribe();
    expect(pendingRequest.cancelled).toBe(true);

    const next = vi.fn();
    atAGlance.subscribe(next);
    httpMock.expectOne(apiUrl).flush(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK);
    expect(next).toHaveBeenCalledExactlyOnceWith(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK);
  });

  it('should getDefendantAccountParty', () => {
    const account_id: number = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/${OPAL_FINES_PATHS.defendantAccountParties}/${FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.defendant_account_party_id}`;
    const expectedResponse = OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK;

    service
      .getDefendantAccountParty(account_id, FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.defendant_account_party_id)
      .subscribe((response) => {
        response.version = OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK.version;
        expect(response).toEqual(expectedResponse);
      });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(expectedResponse);
  });

  it('should return cached defendant account party data on repeated calls', () => {
    const account_id = 77;
    const partyId = FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.defendant_account_party_id;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/${OPAL_FINES_PATHS.defendantAccountParties}/${partyId}`;

    service.getDefendantAccountParty(account_id, partyId).subscribe();

    const req = httpMock.expectOne(apiUrl);
    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK);

    service.getDefendantAccountParty(account_id, partyId).subscribe((response) => {
      expect(response).toEqual(OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK);
    });

    httpMock.expectNone(apiUrl);
  });

  it('refreshes matching defendant party data without invalidating other consumers', () => {
    const accountId = 77;
    const partyId = '11';
    const url = `${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/${OPAL_FINES_PATHS.defendantAccountParties}/${partyId}`;
    const welshParty = OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK;
    const englishParty = structuredClone(welshParty);
    englishParty.defendant_account_party.language_preferences!.document_language_preference = {
      language_code: 'EN',
      language_display_name: 'English only',
    };
    const localErrors = { handleErrorsLocally: true };

    service.getDefendantAccountParty(accountId, partyId).subscribe();
    httpMock.expectOne(url).flush(englishParty);
    service.getDefendantAccountParty(accountId, partyId, localErrors).subscribe();
    httpMock.expectOne(url).flush(englishParty);

    service.getDefendantAccountParty(accountId, partyId, { ...localErrors, refresh: true }).subscribe((data) => {
      expect(data.defendant_account_party).toEqual(welshParty.defendant_account_party);
    });
    httpMock.expectOne(url).flush(welshParty);

    service.getDefendantAccountParty(accountId, partyId).subscribe((data) => {
      expect(data.defendant_account_party).toEqual(englishParty.defendant_account_party);
    });
    httpMock.expectNone(url);
  });

  it('scopes defendant parties to both identifiers and invalidates them on account cache clear', () => {
    const partyA = OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK;
    const partyB = structuredClone(partyA);
    partyB.defendant_account_party.language_preferences!.document_language_preference = {
      language_code: 'EN',
      language_display_name: 'English only',
    };
    const path = (accountId: number, partyId: string) =>
      `${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/${OPAL_FINES_PATHS.defendantAccountParties}/${partyId}`;

    const read = (accountId: number, partyId: string, expected: typeof partyA) =>
      service.getDefendantAccountParty(accountId, partyId).subscribe((data) => {
        expect(data.defendant_account_party.language_preferences).toEqual(
          expected.defendant_account_party.language_preferences,
        );
      });

    read(77, '11', partyA);
    read(78, '11', partyB);
    read(77, '12', partyB);
    httpMock.expectOne(path(77, '12')).flush(partyB);
    httpMock.expectOne(path(78, '11')).flush(partyB);
    httpMock.expectOne(path(77, '11')).flush(partyA);

    read(77, '11', partyA);
    httpMock.expectNone(path(77, '11'));
    service.clearAccountDetailsCache();
    read(77, '11', partyB);
    httpMock.expectOne(path(77, '11')).flush(partyB);

    service.clearCache('defendantAccountPartyCache$');
    read(77, '11', partyA);
    httpMock.expectOne(path(77, '11')).flush(partyA);
  });

  it('should getParentOrGuardianAccountParty', () => {
    const account_id: number = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/${OPAL_FINES_PATHS.defendantAccountParties}/${FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.defendant_account_party_id}`;
    const expectedResponse = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PARENT_OR_GUARDIAN_TAB_REF_DATA_MOCK;

    service
      .getParentOrGuardianAccountParty(account_id, FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.parent_guardian_party_id)
      .subscribe((response) => {
        response.version = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PARENT_OR_GUARDIAN_TAB_REF_DATA_MOCK.version;
        expect(response).toEqual(expectedResponse);
      });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(expectedResponse);
  });

  it('should return cached parent or guardian account party data on repeated calls', () => {
    const account_id = 77;
    const partyId = FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.parent_guardian_party_id;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/${OPAL_FINES_PATHS.defendantAccountParties}/${partyId}`;
    const expectedResponse = {
      ...OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PARENT_OR_GUARDIAN_TAB_REF_DATA_MOCK,
      version: null,
    };

    service.getParentOrGuardianAccountParty(account_id, partyId).subscribe();

    const req = httpMock.expectOne(apiUrl);
    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PARENT_OR_GUARDIAN_TAB_REF_DATA_MOCK);

    service.getParentOrGuardianAccountParty(account_id, partyId).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    httpMock.expectNone(apiUrl);
  });

  it('should getDefendantAccountFixedPenalty', () => {
    const account_id: number = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/fixed-penalty`;
    const expectedResponse = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_FIXED_PENALTY_MOCK;

    service.getDefendantAccountFixedPenalty(account_id).subscribe((response) => {
      response.version = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_FIXED_PENALTY_MOCK.version;
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(expectedResponse);
  });

  it('should return cached defendant account fixed penalty data on repeated calls', () => {
    const account_id = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/fixed-penalty`;
    const expectedResponse = {
      ...OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_FIXED_PENALTY_MOCK,
      version: null,
    };

    service.getDefendantAccountFixedPenalty(account_id).subscribe();

    const req = httpMock.expectOne(apiUrl);
    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_FIXED_PENALTY_MOCK);

    service.getDefendantAccountFixedPenalty(account_id).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    httpMock.expectNone(apiUrl);
  });

  it('should getDefendantAccountEnforcementStatus', () => {
    const account_id: number = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/enforcement-status`;
    const expectedResponse = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK;

    service.getDefendantAccountEnforcementStatus(account_id).subscribe((response) => {
      response.version = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK.version;
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(expectedResponse);
  });

  it('should return cached defendant account enforcement status on repeated calls', () => {
    const account_id = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/enforcement-status`;
    const expectedResponse = {
      ...OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK,
      version: null,
    };

    service.getDefendantAccountEnforcementStatus(account_id).subscribe();

    const req = httpMock.expectOne(apiUrl);
    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);

    service.getDefendantAccountEnforcementStatus(account_id).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    httpMock.expectNone(apiUrl);
  });

  it('should getDefendantAccountImpositionsTabData', () => {
    const account_id: number = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/impositions`;
    const expectedResponse = {
      ...OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK,
      version: '"123"',
    };

    service.getDefendantAccountImpositionsTabData(account_id).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, {
      headers: { ETag: '"123"' },
    });
  });

  it('should return cached defendant account impositions data on repeated calls', () => {
    const account_id = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/impositions`;
    const expectedResponse = {
      ...OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK,
      version: null,
    };

    service.getDefendantAccountImpositionsTabData(account_id).subscribe();

    const req = httpMock.expectOne(apiUrl);
    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK);

    service.getDefendantAccountImpositionsTabData(account_id).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    httpMock.expectNone(apiUrl);
  });

  it('should getDefendantAccountPaymentTermsTabData', () => {
    const account_id: number = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/payment-terms/latest`;
    const expectedResponse = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK;

    service.getDefendantAccountPaymentTermsLatest(account_id).subscribe((response) => {
      response.version = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK.version;
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(expectedResponse);
  });

  it('should return cached defendant account payment terms latest data on repeated calls', () => {
    const account_id = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/payment-terms/latest`;

    service.getDefendantAccountPaymentTermsLatest(account_id).subscribe();

    const req = httpMock.expectOne(apiUrl);
    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK);

    service.getDefendantAccountPaymentTermsLatest(account_id).subscribe((response) => {
      expect(response).toEqual(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK);
    });

    httpMock.expectNone(apiUrl);
  });

  it('should getDefendantAccountPaymentTermsTabData and clear cache', () => {
    const account_id: number = 77;
    service['cache']['defendantAccountPaymentTermsLatestCache$'] = of(
      OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK,
    );
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/payment-terms/latest`;
    const expectedResponse = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK;

    service.getDefendantAccountPaymentTermsLatest(account_id, true).subscribe((response) => {
      response.version = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK.version;
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(expectedResponse);
  });

  it('should getDefendantAccountHistoryAndNotesTabData', () => {
    const account_id: number = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/history`;
    const expectedResponse = {
      ...OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK,
      version: '"123"',
    };

    service.getDefendantAccountHistoryAndNotesTabData(account_id).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys()).toEqual([]);

    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK, {
      headers: { ETag: '"123"' },
    });
  });

  it('should return cached defendant account history data on repeated unfiltered calls', () => {
    const account_id = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/history`;

    service.getDefendantAccountHistoryAndNotesTabData(account_id).subscribe();

    const req = httpMock.expectOne(apiUrl);
    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK);

    service.getDefendantAccountHistoryAndNotesTabData(account_id).subscribe((response) => {
      expect(response).toEqual(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK);
    });

    httpMock.expectNone(apiUrl);
  });

  it('should send a GET request to defendant account history with filter query params', () => {
    const account_id = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/history`;

    service
      .getDefendantAccountHistoryAndNotesTabData(account_id, OPAL_FINES_DEFENDANT_ACCOUNT_HISTORY_PARAMS_MOCK)
      .subscribe((response) => {
        expect(response).toEqual(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK);
      });

    const req = httpMock.expectOne((request) => request.url === apiUrl);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('dateFrom')).toBe(OPAL_FINES_DEFENDANT_ACCOUNT_HISTORY_PARAMS_MOCK.dateFrom);
    expect(req.request.params.get('dateTo')).toBe(OPAL_FINES_DEFENDANT_ACCOUNT_HISTORY_PARAMS_MOCK.dateTo);
    expect(req.request.params.get('itemTypes')).toBe(OPAL_FINES_DEFENDANT_ACCOUNT_HISTORY_PARAMS_MOCK.itemTypes);

    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK);
  });

  it('should getDefendantAccountConsolidatedAccounts', () => {
    const account_id = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/consolidated-accounts`;
    const expectedResponse = {
      ...OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_CONSOLIDATED_ACCOUNTS_MOCK,
      version: '"123"',
    };

    service.getDefendantAccountConsolidatedAccounts(account_id).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_CONSOLIDATED_ACCOUNTS_MOCK.consolidated_accounts, {
      headers: { ETag: '"123"' },
    });
  });

  it('should return cached defendant account consolidated accounts on repeated calls', () => {
    const account_id = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/consolidated-accounts`;
    const expectedResponse = {
      ...OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_CONSOLIDATED_ACCOUNTS_MOCK,
      version: null,
    };

    service.getDefendantAccountConsolidatedAccounts(account_id).subscribe();

    const req = httpMock.expectOne(apiUrl);
    req.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_CONSOLIDATED_ACCOUNTS_MOCK.consolidated_accounts);

    service.getDefendantAccountConsolidatedAccounts(account_id).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    httpMock.expectNone(apiUrl);
  });

  it('should return no consolidated accounts when the response body is null', () => {
    const account_id = 77;
    const apiUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/consolidated-accounts`;

    service.getDefendantAccountConsolidatedAccounts(account_id).subscribe((response) => {
      expect(response).toEqual({ consolidated_accounts: [], version: null });
    });

    const req = httpMock.expectOne(apiUrl);
    req.flush(null);
  });

  it('should send a POST request to add note API with correct payload and return mock response', () => {
    const payload: IOpalFinesAddNotePayload = OPAL_FINES_ADD_NOTE_PAYLOAD_MOCK;
    const version = '1';
    const businessUnitId = '78';
    const expectedUrl = OPAL_FINES_PATHS.notes;

    service.addNote(payload, version, businessUnitId).subscribe((response) => {
      expect(response.note_id).toBeGreaterThan(0);
      expect(response.note_id).toBeLessThanOrEqual(100000);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    expect(req.request.headers.get('If-Match')).toBe(version);
    expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);
    req.flush(OPAL_FINES_ADD_NOTE_RESPONSE_MOCK);
  });

  it('should return a response with server-generated fields when using real API', () => {
    const payload: IOpalFinesAddNotePayload = OPAL_FINES_ADD_NOTE_PAYLOAD_MOCK;
    const version = '1';
    const businessUnitId = '78';
    const mockResponse = OPAL_FINES_ADD_NOTE_RESPONSE_MOCK;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const httpPostSpy = vi.spyOn<any, any>(service['http'], 'post').mockReturnValue(of(mockResponse));

    service.addNote(payload, version, businessUnitId).subscribe((response) => {
      expect(response).toEqual(mockResponse);
    });

    expect(httpPostSpy).toHaveBeenCalledWith(OPAL_FINES_PATHS.notes, payload, {
      headers: { 'If-Match': version, 'Business-Unit-Id': businessUnitId },
    });
  });

  it('should generate random note_id and current timestamp in mock response', () => {
    const payload: IOpalFinesAddNotePayload = OPAL_FINES_ADD_NOTE_PAYLOAD_MOCK;
    const version = '1';
    const businessUnitId = '78';

    const responses: number[] = [];
    for (let i = 0; i < 5; i++) {
      service.addNote(payload, version, businessUnitId).subscribe((response) => {
        responses.push(response.note_id);
        expect(response.note_id).toBeGreaterThan(0);
        expect(response.note_id).toBeLessThanOrEqual(100000);
      });

      const req = httpMock.expectOne(OPAL_FINES_PATHS.notes);
      expect(req.request.method).toBe('POST');
      expect(req.request.headers.get('If-Match')).toBe(version);
      expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);
      req.flush(OPAL_FINES_ADD_NOTE_RESPONSE_MOCK);
    }

    const uniqueIds = new Set(responses);
    expect(uniqueIds.size).toBe(1); // Since we're using the same mock response, all IDs will be the same
  });

  it('should preserve all payload fields in the response', () => {
    const payload: IOpalFinesAddNotePayload = {
      activity_note: {
        record_type: 'custom_type',
        record_id: 77,
        note_type: 'Important',
        note_text: 'Custom test note with special characters: áéíóú & symbols!',
      },
    };
    const version = '42';
    const businessUnitId = '78';

    service.addNote(payload, version, businessUnitId).subscribe((response) => {
      expect(response.note_id).toBeDefined();
    });

    const req = httpMock.expectOne(OPAL_FINES_PATHS.notes);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    expect(req.request.headers.get('If-Match')).toBe(version);
    expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);
    req.flush(OPAL_FINES_ADD_NOTE_RESPONSE_MOCK);
  });

  it('should clear the cache using clearCache method', () => {
    service['cache']['defendantAccountAtAGlanceCache$'] = of(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK);
    service.clearCache('defendantAccountAtAGlanceCache$');

    // Verify that the cache for the specified tab is cleared
    expect(service['cache']['defendantAccountAtAGlanceCache$']).toBeNull();
  });

  it('clears only the selected key in a record-backed cache', () => {
    const responses = service['cache'].defendantAccountPartyCache$;
    const party = of(OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK);
    responses['1:10:false'] = party;
    responses['2:20:false'] = party;

    service.clearCache('defendantAccountPartyCache$', '1:10:false');

    expect(responses).toEqual({ '2:20:false': party });
  });

  it('should ignore unknown cache keys when clearing cache', () => {
    const originalCache = structuredClone(service['cache']);

    service.clearCache('unknownCache$' as keyof (typeof service)['cache']);

    expect(service['cache']).toEqual(originalCache);
  });

  it('should clear grouped caches using dedicated methods', () => {
    service['cache']['draftAccountsCache$']['key'] = of(OPAL_FINES_DRAFT_ACCOUNTS_MOCK);
    service['cache']['defendantAccountAtAGlanceCache$'] = of(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK);

    service.clearDraftAccountsCache();
    service.clearAccountDetailsCache();

    expect(service['cache']['draftAccountsCache$']).toEqual({});
    expect(service['cache']['defendantAccountAtAGlanceCache$']).toBeNull();
  });

  it('should clear all account detail caches', () => {
    service['cache']['defendantAccountAtAGlanceCache$'] = of(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK);
    service['cache']['defendantAccountPartyCache$']['77:11'] = of(OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK);
    service['cache']['defendantAccountParentOrGuardianAccountPartyCache$'] = of(
      OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK,
    );
    service['cache']['defendantAccountEnforcementCache$'] = of(
      OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK,
    );
    service['cache']['defendantAccountImpositionsCache$'] = of(
      OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK,
    );
    service['cache']['defendantAccountHistoryAndNotesCache$'] = of(
      OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK,
    );
    service['cache']['defendantAccountPaymentTermsLatestCache$'] = of(
      OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK,
    );
    service['cache']['defendantAccountFixedPenaltyCache$'] = of(
      OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_FIXED_PENALTY_MOCK,
    );
    service['cache']['defendantAccountConsolidatedAccountsCache$'] = of(
      OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_CONSOLIDATED_ACCOUNTS_MOCK,
    );
    service['cache']['minorCreditorAccountAtAGlanceCache$'] = of(
      OPAL_FINES_ACCOUNT_MINOR_CREDITOR_AT_A_GLANCE_WITH_DEFENDANT_MOCK,
    );

    service.clearAccountDetailsCache();

    expect(service['cache']['defendantAccountAtAGlanceCache$']).toBeNull();
    expect(service['cache']['defendantAccountPartyCache$']).toEqual({});
    expect(service['cache']['defendantAccountParentOrGuardianAccountPartyCache$']).toBeNull();
    expect(service['cache']['defendantAccountEnforcementCache$']).toBeNull();
    expect(service['cache']['defendantAccountImpositionsCache$']).toBeNull();
    expect(service['cache']['defendantAccountHistoryAndNotesCache$']).toBeNull();
    expect(service['cache']['defendantAccountPaymentTermsLatestCache$']).toBeNull();
    expect(service['cache']['defendantAccountFixedPenaltyCache$']).toBeNull();
    expect(service['cache']['defendantAccountConsolidatedAccountsCache$']).toBeNull();
    expect(service['cache']['minorCreditorAccountAtAGlanceCache$']).toBeNull();
  });

  it('should clear draft accounts cache', () => {
    service['cache']['draftAccountsCache$']['key'] = of(OPAL_FINES_DRAFT_ACCOUNTS_MOCK);

    service.clearDraftAccountsCache();

    expect(service['cache']['draftAccountsCache$']).toEqual({});
  });

  it('should clear all caches', () => {
    service['cache']['draftAccountsCache$']['key'] = of(OPAL_FINES_DRAFT_ACCOUNTS_MOCK);
    service['cache']['defendantAccountAtAGlanceCache$'] = of(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK);
    service['cache']['courtRefDataCache$']['1'] = of(OPAL_FINES_COURT_REF_DATA_MOCK);
    service['cache']['businessUnitsCache$'] = of(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK);
    service['cache']['localJusticeAreasLjaTypeCache$']['adult'] = of(OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK);
    service['cache']['offenceCodesCache$']['code'] = of(OPAL_FINES_OFFENCES_REF_DATA_MOCK);
    service['cache']['reportsCache$']['operational_report_enforcement'] = of({
      report_id: 'operational_report_enforcement',
      report_title: 'Operational reports (by enforcement)',
    });

    service.clearAllCaches();

    expect(service['cache']['draftAccountsCache$']).toEqual({});
    expect(service['cache']['defendantAccountAtAGlanceCache$']).toBeNull();
    expect(service['cache']['courtRefDataCache$']).toEqual({});
    expect(service['cache']['businessUnitsCache$']).toBeNull();
    expect(service['cache']['localJusticeAreasLjaTypeCache$']).toEqual({});
    expect(service['cache']['offenceCodesCache$']).toEqual({});
    expect(service['cache']['reportsCache$']).toEqual({});
  });

  it('should send a POST request to search defendant accounts API with correct body', () => {
    const filters = OPAL_FINES_DEFENDANT_ACCOUNT_SEARCH_PARAMS_INDIVIDUAL_MOCK;
    const expectedResponse = OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK;
    const apiUrl = `${OPAL_FINES_PATHS.searchDefendantAccounts}`;

    service.getDefendantAccounts(filters).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(filters);

    req.flush(expectedResponse);
  });

  it('should handle errors when search defendant accounts API fails', () => {
    const filters = OPAL_FINES_DEFENDANT_ACCOUNT_SEARCH_PARAMS_INDIVIDUAL_MOCK;
    const apiUrl = `${OPAL_FINES_PATHS.searchDefendantAccounts}`;
    const errorMessage = 'Failed to search defendant accounts';

    service.getDefendantAccounts(filters).subscribe({
      next: () => {
        throw new Error('Expected an error, but got a response');
      },
      error: (error) => {
        expect(error).toBeTruthy();
        expect(error.status).toBe(500);
        expect(error.statusText).toBe(errorMessage);
      },
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');

    req.flush({ message: errorMessage }, { status: 500, statusText: errorMessage });
  });

  it('should send a POST request to search creditor accounts API with correct body', () => {
    const filters = OPAL_FINES_CREDITOR_ACCOUNT_SEARCH_PARAMS_INDIVIDUAL_MOCK;
    const expectedResponse = OPAL_FINES_CREDITOR_ACCOUNTS_RESPONSE_MOCK;
    const apiUrl = `${OPAL_FINES_PATHS.searchMinorCreditorAccounts}`;

    service.getMinorCreditorAccounts(filters).subscribe((response) => {
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(filters);

    req.flush(expectedResponse);
  });

  it('should handle errors when search creditor accounts API fails', () => {
    const filters = OPAL_FINES_CREDITOR_ACCOUNT_SEARCH_PARAMS_INDIVIDUAL_MOCK;
    const apiUrl = `${OPAL_FINES_PATHS.searchMinorCreditorAccounts}`;
    const errorMessage = 'Failed to search creditor accounts';

    service.getMinorCreditorAccounts(filters).subscribe({
      next: () => {
        throw new Error('Expected an error, but got a response');
      },
      error: (error) => {
        expect(error).toBeTruthy();
        expect(error.status).toBe(500);
        expect(error.statusText).toBe(errorMessage);
      },
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');

    req.flush({ message: errorMessage }, { status: 500, statusText: errorMessage });
  });

  describe('updateApr', () => {
    const url = '/opal-fines-service/defendant-accounts/141/alternate-payment-references/11';

    it('patches only the selected reference with exact text, quoted account ETag', () => {
      const result = vi.fn();
      const reference = { alternate_payment_reference_id: 11, apr_text: ' MiXeD-123 ' };
      service.updateApr(141, 11, { apr_text: ' MiXeD-123 ' }, '"7"').subscribe(result);
      const request = httpMock.expectOne(url);

      expect(request.request.method).toBe('PATCH');
      expect(request.request.body).toEqual({ apr_text: ' MiXeD-123 ' });
      expect(request.request.headers.keys()).toEqual(['If-Match']);
      expect(request.request.headers.get('If-Match')).toBe('"7"');
      request.flush(reference, { headers: { ETag: '"8"' } });
      expect(result).toHaveBeenCalledWith({ reference, version: '"8"' });
    });

    it('returns a missing response ETag as null rather than reusing the submitted version', () => {
      const result = vi.fn();
      service.updateApr(141, 11, { apr_text: 'Changed' }, '"7"').subscribe(result);
      httpMock.expectOne(url).flush({ alternate_payment_reference_id: 11, apr_text: 'Changed' });

      expect(result).toHaveBeenCalledWith({
        reference: { alternate_payment_reference_id: 11, apr_text: 'Changed' },
        version: null,
      });
    });

    it.each([403, 409, 422, 500, 503])('does not retry a failed PATCH with status %s', (status) => {
      const error = vi.fn();
      service.updateApr(141, 11, { apr_text: 'Changed' }, '"7"').subscribe({ error });
      httpMock.expectOne(url).flush({ status }, { status, statusText: 'Failure' });

      expect(error).toHaveBeenCalledOnce();
      httpMock.expectNone(url);
    });
  });

  it('should return a mock response for patching defendant account', () => {
    const accountId = 123456;
    const updatePayload = {
      comment_and_notes: {
        account_comment: 'Updated comment',
        free_text_note_1: 'Updated note 1',
        free_text_note_2: 'Updated note 2',
        free_text_note_3: 'Updated note 3',
      },
    };

    service.patchDefendantAccount(accountId, updatePayload).subscribe((response) => {
      expect(response.defendant_account_id).toBe(accountId);
      expect(response.message).toBe('Account comments notes updated successfully');
    });

    const req = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${accountId}`);
    expect(req.request.method).toBe('PATCH');
    req.flush({ defendant_account_id: accountId, message: 'Account comments notes updated successfully' });
  });

  it('should handle different payload values in mock response for patching defendant account', () => {
    const accountId = 789012;
    const updatePayload = {
      version: 5,
      comment_and_notes: {
        account_comment: 'Different comment',
        free_text_note_1: null,
        free_text_note_2: null,
        free_text_note_3: null,
      },
    };

    service.patchDefendantAccount(accountId, updatePayload).subscribe((response) => {
      expect(response.defendant_account_id).toBe(accountId);
      expect(response.message).toBe('Account comments notes updated successfully');
    });

    const req = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${accountId}`);
    expect(req.request.method).toBe('PATCH');
    req.flush({ defendant_account_id: accountId, message: 'Account comments notes updated successfully' });
  });

  describe('patchDefendantAccount headers', () => {
    it('should include If-Match and Business-Unit-Id headers when both are provided', () => {
      const accountId = 123456;
      const payload = {
        version: 10,
        comment_and_notes: {
          account_comment: 'Test comment',
          free_text_note_1: null,
          free_text_note_2: null,
          free_text_note_3: null,
        },
      };
      const version = '10';
      const businessUnitId = '2002';

      service.patchDefendantAccount(accountId, payload, version, businessUnitId).subscribe((response) => {
        expect(response).toEqual({ defendant_account_id: accountId });
      });

      const req = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${accountId}`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.headers.get('If-Match')).toBe(version);
      expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);
      req.flush({ defendant_account_id: accountId });
    });

    it('should include only Business-Unit-Id when version is not provided', () => {
      const accountId = 123456;
      const payload = {
        version: 10,
        comment_and_notes: {
          account_comment: 'Test comment',
          free_text_note_1: null,
          free_text_note_2: null,
          free_text_note_3: null,
        },
      };
      const businessUnitId = '2002';

      service.patchDefendantAccount(accountId, payload, undefined, businessUnitId).subscribe((response) => {
        expect(response).toEqual({ defendant_account_id: accountId });
      });

      const req = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${accountId}`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.headers.has('If-Match')).toBe(false);
      expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);
      req.flush({ defendant_account_id: accountId });
    });

    it('should not include If-Match and should include Business-Unit-Id when version is empty string and business unit is empty string', () => {
      const accountId = 123456;
      const payload = {
        version: 10,
        comment_and_notes: {
          account_comment: 'Test comment',
          free_text_note_1: null,
          free_text_note_2: null,
          free_text_note_3: null,
        },
      };
      const version = '';
      const businessUnitId = '';

      service.patchDefendantAccount(accountId, payload, version, businessUnitId).subscribe((response) => {
        expect(response).toEqual({ defendant_account_id: accountId });
      });

      const req = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${accountId}`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.headers.has('If-Match')).toBe(false);
      expect(req.request.headers.get('Business-Unit-Id')).toBe('');
      req.flush({ defendant_account_id: accountId });
    });
  });

  describe('putDefendantAccountPaymentTerms', () => {
    it('should send a PUT request to amend payment terms for a defendant account', () => {
      const defendantAccountId = 123456;
      const businessUnitId = 'TEST_UNIT';
      const ifMatch = 'version123';

      const mockPayload = OPAL_FINES_AMEND_PAYMENT_TERMS_PAY_IN_FULL_PAYLOAD_MOCK;

      service
        .postDefendantAccountPaymentTerms(defendantAccountId, mockPayload, businessUnitId, ifMatch)
        .subscribe((response: IOpalFinesAmendPaymentTermsPayload) => {
          expect(response).toEqual(mockPayload);
        });

      const expectedUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/payment-terms`;
      const req = httpMock.expectOne(expectedUrl);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(mockPayload);
      expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);
      expect(req.request.headers.get('If-Match')).toBe(ifMatch);

      req.flush(mockPayload);
    });

    it('should send a PUT request without optional headers when not provided', () => {
      const defendantAccountId = 123456;

      const mockPayload = OPAL_FINES_AMEND_PAYMENT_TERMS_LUMP_SUM_PAYLOAD_MOCK;

      service
        .postDefendantAccountPaymentTerms(defendantAccountId, mockPayload)
        .subscribe((response: IOpalFinesAmendPaymentTermsPayload) => {
          expect(response).toEqual(mockPayload);
        });

      const expectedUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/payment-terms`;
      const req = httpMock.expectOne(expectedUrl);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(mockPayload);
      expect(req.request.headers.has('Business-Unit-Id')).toBe(false);
      expect(req.request.headers.has('If-Match')).toBe(false);

      req.flush(mockPayload);
    });
  });

  describe('putDefendantAccountParty', () => {
    it('should send a PUT request to amend defendant account party with optional headers', () => {
      const defendantAccountId = 123456;
      const defendantAccountPartyId = 'PARTY-123';
      const version = '8';
      const businessUnitId = '61';
      const payload = OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK.defendant_account_party;
      const expectedResponse = OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK;

      service
        .putDefendantAccountParty(defendantAccountId, defendantAccountPartyId, payload, version, businessUnitId)
        .subscribe((response) => {
          expect(response).toEqual(expectedResponse);
        });

      const expectedUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/${OPAL_FINES_PATHS.defendantAccountParties}/${defendantAccountPartyId}`;
      const req = httpMock.expectOne(expectedUrl);

      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(payload);
      expect(req.request.headers.get('If-Match')).toBe(version);
      expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);

      req.flush(expectedResponse);
    });

    it('should send a PUT request without optional headers when version and businessUnitId are not provided', () => {
      const defendantAccountId = 123456;
      const defendantAccountPartyId = 'PARTY-123';
      const payload = OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK.defendant_account_party;
      const expectedResponse = OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK;

      service.putDefendantAccountParty(defendantAccountId, defendantAccountPartyId, payload).subscribe((response) => {
        expect(response).toEqual(expectedResponse);
      });

      const expectedUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/${OPAL_FINES_PATHS.defendantAccountParties}/${defendantAccountPartyId}`;
      const req = httpMock.expectOne(expectedUrl);

      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(payload);
      expect(req.request.headers.has('If-Match')).toBe(false);
      expect(req.request.headers.has('Business-Unit-Id')).toBe(false);

      req.flush(expectedResponse);
    });
  });

  describe('postDefendantAccountParty', () => {
    it('should send a POST request to add a defendant account party with version and business unit headers', () => {
      const defendantAccountId = 123456;
      const version = '1';
      const businessUnitId = '61';
      const payload = {
        defendant_account_party: OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK.defendant_account_party,
      };
      const expectedResponse = OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK;

      service.postDefendantAccountParty(defendantAccountId, payload, version, businessUnitId).subscribe((response) => {
        expect(response).toEqual(expectedResponse);
      });

      const expectedUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/${OPAL_FINES_PATHS.defendantAccountParties}`;
      const req = httpMock.expectOne(expectedUrl);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      expect(req.request.headers.get('If-Match')).toBe(version);
      expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);

      req.flush(expectedResponse);
    });

    it('should send a POST request without optional headers when businessUnitId is not provided', () => {
      const defendantAccountId = 123456;
      const payload = {
        defendant_account_party: OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK.defendant_account_party,
      };
      const expectedResponse = OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK;

      service.postDefendantAccountParty(defendantAccountId, payload).subscribe((response) => {
        expect(response).toEqual(expectedResponse);
      });

      const expectedUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/${OPAL_FINES_PATHS.defendantAccountParties}`;
      const req = httpMock.expectOne(expectedUrl);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      expect(req.request.headers.has('If-Match')).toBe(false);
      expect(req.request.headers.has('Business-Unit-Id')).toBe(false);

      req.flush(expectedResponse);
    });
  });

  describe('deleteApr', () => {
    const url = '/opal-fines-service/defendant-accounts/141/alternate-payment-references/11';
    const reference: IOpalFinesApr = {
      alternate_payment_reference_id: 11,
      defendant_account_id: 141,
      business_unit_id: 77,
      relationship: 'APR',
      category: 'APR',
      apr_text: 'TEST-REFERENCE',
      created_at: '2026-06-01T12:00:00Z',
      updated_at: null,
    };
    it('deletes the selected reference with the exact account If-Match and maps the HTTP 200 item and new ETag', () => {
      const result = vi.fn();

      service.deleteApr(141, 11, '"7"').subscribe(result);

      const request = httpMock.expectOne(url);
      expect(request.request.method).toBe('DELETE');
      expect(request.request.headers.get('If-Match')).toBe('"7"');
      expect(request.request.headers.has('Business-Unit-Id')).toBe(false);
      expect(request.request.body).toBeNull();
      request.flush(reference, { status: 200, statusText: 'OK', headers: { ETag: '"8"' } });
      expect(result).toHaveBeenCalledExactlyOnceWith({ reference, version: '"8"' });
    });

    it.each(['APR', 'CONSOLIDATED', 'AMALGAMATED'] as const)(
      'preserves the deleted %s reference returned by the service',
      (relationship) => {
        const result = vi.fn();
        const deleted = { ...reference, relationship };

        service.deleteApr(141, 11, '"7"').subscribe(result);
        httpMock.expectOne(url).flush(deleted, { headers: { ETag: '"8"' } });

        expect(result).toHaveBeenCalledWith({ reference: deleted, version: '"8"' });
      },
    );

    it('represents a missing response ETag explicitly', () => {
      const result = vi.fn();

      service.deleteApr(141, 11, '"7"').subscribe(result);
      httpMock.expectOne(url).flush(reference);

      expect(result).toHaveBeenCalledWith({ reference, version: null });
    });

    it.each([409, 503, 504])('does not replay a DELETE after HTTP %s and propagates the error', (status) => {
      const next = vi.fn();
      const error = vi.fn();
      service.deleteApr(141, 11, '"7"').subscribe({ next, error });
      const failure = { status, title: 'Test request failure', retriable: status !== 409 };

      httpMock.expectOne(url).flush(failure, { status, statusText: 'Test request failure' });

      httpMock.expectNone(url);
      expect(next).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ status, error: failure }));
    });
  });

  describe('deleteDefendantAccountParty', () => {
    it('should send a DELETE request with version and business unit headers', () => {
      const defendantAccountId = 123456;
      const defendantAccountPartyId = 'PARTY-123';
      const version = '8';
      const businessUnitId = '61';
      const payload = {
        defendant_account_party_id: defendantAccountPartyId,
      };

      service
        .deleteDefendantAccountParty(defendantAccountId, defendantAccountPartyId, payload, version, businessUnitId)
        .subscribe();

      const expectedUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/${OPAL_FINES_PATHS.defendantAccountParties}/${defendantAccountPartyId}`;
      const req = httpMock.expectOne(expectedUrl);

      expect(req.request.method).toBe('DELETE');
      expect(req.request.body).toEqual(payload);
      expect(req.request.headers.get('If-Match')).toBe(version);
      expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);

      req.flush(null);
    });

    it('should send a DELETE request without optional headers when not provided', () => {
      const defendantAccountId = 123456;
      const defendantAccountPartyId = 'PARTY-123';
      const payload = {
        defendant_account_party_id: defendantAccountPartyId,
      };

      service.deleteDefendantAccountParty(defendantAccountId, defendantAccountPartyId, payload).subscribe();

      const expectedUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/${OPAL_FINES_PATHS.defendantAccountParties}/${defendantAccountPartyId}`;
      const req = httpMock.expectOne(expectedUrl);

      expect(req.request.method).toBe('DELETE');
      expect(req.request.body).toEqual(payload);
      expect(req.request.headers.has('If-Match')).toBe(false);
      expect(req.request.headers.has('Business-Unit-Id')).toBe(false);

      req.flush(null);
    });
  });

  it('should getMinorCreditorAccountHeader', () => {
    const accountId = 456;
    const expectedResponse = FINES_ACC_MINOR_CREDITOR_DETAILS_HEADER_MOCK;
    const apiUrl = `${OPAL_FINES_PATHS.minorCreditorAccounts}/${accountId}/header-summary`;

    service.getMinorCreditorAccountHeadingData(accountId).subscribe((response) => {
      response.version = FINES_ACC_MINOR_CREDITOR_DETAILS_HEADER_MOCK.version;
      expect(response).toEqual(expectedResponse);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(expectedResponse);
  });

  it('should getMajorCreditorAccountHeader', () => {
    const accountId = 10770000000085;
    const expectedResponse = FINES_ACC_MAJOR_CREDITOR_DETAILS_HEADER_MOCK;
    const apiUrl = `${OPAL_FINES_PATHS.majorCreditorAccounts}/${accountId}/header-summary`;

    service.getMajorCreditorAccountHeadingData(accountId).subscribe((response) => {
      expect(response).toEqual({ ...expectedResponse, version: '"2"' });
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');

    req.flush(expectedResponse, { headers: { ETag: '"2"' } });
  });

  it('should add a defendant account payment card request with headers and context', () => {
    const defendantAccountId = 123456;
    const version = '2';
    const businessUnitId = '61';
    const businessUnitUserId = 'USER99';

    service
      .addDefendantAccountPaymentCardRequest(defendantAccountId, version, businessUnitId, businessUnitUserId)
      .subscribe((response) => {
        expect(response).toEqual({ defendant_account_id: defendantAccountId });
      });

    const req = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/payment-card-request`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    expect(req.request.headers.get('If-Match')).toBe(version);
    expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);
    expect(req.request.headers.get('Business-Unit-User-Id')).toBe(businessUnitUserId);

    req.flush({ defendant_account_id: defendantAccountId });
  });

  it('should add a defendant account payment card request without optional headers', () => {
    const defendantAccountId = 123456;
    const version = '';
    const businessUnitId = undefined as unknown as string;
    const businessUnitUserId = undefined as unknown as string;

    service
      .addDefendantAccountPaymentCardRequest(defendantAccountId, version, businessUnitId, businessUnitUserId)
      .subscribe((response) => {
        expect(response).toEqual({ defendant_account_id: defendantAccountId });
      });

    const req = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/payment-card-request`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    expect(req.request.headers.has('If-Match')).toBe(false);
    expect(req.request.headers.has('Business-Unit-Id')).toBe(false);
    expect(req.request.headers.has('Business-Unit-User-Id')).toBe(false);

    req.flush({ defendant_account_id: defendantAccountId });
  });

  describe('addEnforcementAction', () => {
    it('should send a POST request with payload and optional headers', () => {
      const defendantAccountId = 123456;
      const version = '2';
      const businessUnitId = '61';
      const payload = {
        result_id: 'REM',
        enforcement_result_responses: [{ parameter_name: 'reason', response: 'Reason entered' }],
      };

      service.addEnforcementAction(defendantAccountId, payload, version, businessUnitId).subscribe((response) => {
        expect(response).toEqual(payload);
      });

      const req = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/enforcements`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      expect(req.request.headers.get('If-Match')).toBe(version);
      expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);

      req.flush(payload);
    });

    it('should send a POST request without optional headers when not provided', () => {
      const defendantAccountId = 123456;
      const payload = {
        result_id: 'REM',
        enforcement_result_responses: [],
      };

      service.addEnforcementAction(defendantAccountId, payload).subscribe((response) => {
        expect(response).toEqual(payload);
      });

      const req = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/enforcements`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      expect(req.request.headers.has('If-Match')).toBe(false);
      expect(req.request.headers.has('Business-Unit-Id')).toBe(false);

      req.flush(payload);
    });
  });

  describe('removeEnforcementHold', () => {
    it('should send a PATCH request with payload and required headers', () => {
      const defendantAccountId = 123456;
      const businessUnitId = '61';
      const version = '2';
      const payload = {
        reason: 'Removed',
      };

      service.removeEnforcementHold(defendantAccountId, payload, businessUnitId, version).subscribe((response) => {
        expect(response).toBeNull();
      });

      const req = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/remove-enf-hold`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(payload);
      expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);
      expect(req.request.headers.get('If-Match')).toBe(version);

      req.flush(null);
    });

    it('should omit conditional headers when their values are unavailable', () => {
      const defendantAccountId = 123456;
      const payload = {
        reason: 'Removed',
      };

      service
        .removeEnforcementHold(defendantAccountId, payload, undefined as unknown as string)
        .subscribe((response) => {
          expect(response).toBeNull();
        });

      const req = httpMock.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/remove-enf-hold`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(payload);
      expect(req.request.headers.has('Business-Unit-Id')).toBe(false);
      expect(req.request.headers.has('If-Match')).toBe(false);

      req.flush(null);
    });
  });

  describe('getMinorCreditorAccountAtAGlance', () => {
    it('should return cached minor creditor at-a-glance data if available', () => {
      const account_id: number = 77;
      const expectedResponse = OPAL_FINES_ACCOUNT_MINOR_CREDITOR_AT_A_GLANCE_WITH_DEFENDANT_MOCK;
      service['cache']['minorCreditorAccountAtAGlanceCache$'] = of(expectedResponse);

      service.getMinorCreditorAccountAtAGlance(account_id).subscribe((response) => {
        expect(response).toEqual(expectedResponse);
      });

      httpMock.expectNone(`${OPAL_FINES_PATHS.minorCreditorAccounts}/${account_id}/at-a-glance`);
    });

    it('should make a minor creditor at-a-glance API call if cache is not available', () => {
      const account_id: number = 77;
      const expectedResponse = OPAL_FINES_ACCOUNT_MINOR_CREDITOR_AT_A_GLANCE_WITH_DEFENDANT_MOCK;

      service.getMinorCreditorAccountAtAGlance(account_id).subscribe((response) => {
        expect(response).toEqual(expectedResponse);
      });

      const req = httpMock.expectOne(`${OPAL_FINES_PATHS.minorCreditorAccounts}/${account_id}/at-a-glance`);
      expect(req.request.method).toBe('GET');
      req.flush(expectedResponse);
    });
  });

  describe('getMajorCreditorAccountAtAGlance', () => {
    it('should return cached major creditor at-a-glance data if available', () => {
      const account_id: number = 77;
      const expectedResponse = OPAL_FINES_ACCOUNT_MAJOR_CREDITOR_AT_A_GLANCE_MOCK;
      service['cache']['majorCreditorAccountAtAGlanceCache$'] = of(expectedResponse);

      service.getMajorCreditorAccountAtAGlance(account_id).subscribe((response) => {
        expect(response).toEqual(expectedResponse);
      });

      httpMock.expectNone(`${OPAL_FINES_PATHS.majorCreditorAccounts}/${account_id}/at-a-glance`);
    });

    it('should make a major creditor at-a-glance API call if cache is not available', () => {
      const account_id: number = 77;
      const expectedResponse = OPAL_FINES_ACCOUNT_MAJOR_CREDITOR_AT_A_GLANCE_MOCK;

      service.getMajorCreditorAccountAtAGlance(account_id).subscribe((response) => {
        expect(response).toEqual(expectedResponse);
      });

      const req = httpMock.expectOne(`${OPAL_FINES_PATHS.majorCreditorAccounts}/${account_id}/at-a-glance`);
      expect(req.request.method).toBe('GET');
      req.flush(expectedResponse);
    });
  });

  describe('getMinorCreditorAccount', () => {
    it('should return cached minor creditor account data if available', () => {
      const account_id: number = 77;
      const expectedResponse = OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_MOCK;
      service['cache']['minorCreditorAccountCreditorCache$'] = of(expectedResponse);

      service.getMinorCreditorAccount(account_id).subscribe((response) => {
        expect(response).toEqual(expectedResponse);
      });

      httpMock.expectNone(`${OPAL_FINES_PATHS.minorCreditorAccounts}/${account_id}`);
    });

    it('should make a minor creditor account API call if cache is not available', () => {
      const account_id: number = 77;
      const expectedResponse = OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_MOCK;

      service.getMinorCreditorAccount(account_id).subscribe((response) => {
        expect(response).toEqual(expectedResponse);
      });

      expect(service['cache']['minorCreditorAccountCreditorCache$']).toBeTruthy();
      const req = httpMock.expectOne(`${OPAL_FINES_PATHS.minorCreditorAccounts}/${account_id}`);
      expect(req.request.method).toBe('GET');
      req.flush(expectedResponse);
    });
  });

  describe('getMajorCreditorAccountHistoryAndNotesTabData', () => {
    it('should get major creditor account history and notes data without query params', () => {
      const account_id: number = 77;
      const apiUrl = `${OPAL_FINES_PATHS.majorCreditorAccounts}/${account_id}/history`;
      const expectedResponse = {
        ...OPAL_FINES_ACCOUNT_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK,
        version: '"123"',
      };

      service.getMajorCreditorAccountHistoryAndNotesTabData(account_id).subscribe((response) => {
        expect(response).toEqual(expectedResponse);
      });

      const req = httpMock.expectOne(apiUrl);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.keys()).toEqual([]);

      req.flush(OPAL_FINES_ACCOUNT_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK, {
        headers: { ETag: '"123"' },
      });
    });

    it('should return cached major creditor account history data on repeated unfiltered calls', () => {
      const account_id = 77;
      const apiUrl = `${OPAL_FINES_PATHS.majorCreditorAccounts}/${account_id}/history`;

      service.getMajorCreditorAccountHistoryAndNotesTabData(account_id).subscribe();

      const req = httpMock.expectOne(apiUrl);
      req.flush(OPAL_FINES_ACCOUNT_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK);

      service.getMajorCreditorAccountHistoryAndNotesTabData(account_id).subscribe((response) => {
        expect(response).toEqual(OPAL_FINES_ACCOUNT_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK);
      });

      httpMock.expectNone(apiUrl);
    });

    it('should send a GET request to major creditor account history with filter query params', () => {
      const account_id = 77;
      const apiUrl = `${OPAL_FINES_PATHS.majorCreditorAccounts}/${account_id}/history`;

      service
        .getMajorCreditorAccountHistoryAndNotesTabData(
          account_id,
          OPAL_FINES_MAJOR_CREDITOR_ACCOUNT_HISTORY_PARAMS_MOCK,
        )
        .subscribe((response) => {
          expect(response).toEqual(OPAL_FINES_ACCOUNT_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK);
        });

      const req = httpMock.expectOne((request) => request.url === apiUrl);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('dateFrom')).toBe(OPAL_FINES_MAJOR_CREDITOR_ACCOUNT_HISTORY_PARAMS_MOCK.dateFrom);
      expect(req.request.params.get('dateTo')).toBe(OPAL_FINES_MAJOR_CREDITOR_ACCOUNT_HISTORY_PARAMS_MOCK.dateTo);
      expect(req.request.params.get('itemTypes')).toBeNull();

      req.flush(OPAL_FINES_ACCOUNT_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK);
    });
  });

  describe('getMinorCreditorAccountHistoryAndNotesTabData', () => {
    it('should get minor creditor account history and notes data without query params', () => {
      const account_id: number = 77;
      const apiUrl = `${OPAL_FINES_PATHS.minorCreditorAccounts}/${account_id}/history`;
      const expectedResponse = {
        ...OPAL_FINES_ACCOUNT_MINOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK,
        version: '"123"',
      };

      service.getMinorCreditorAccountHistoryAndNotesTabData(account_id).subscribe((response) => {
        expect(response).toEqual(expectedResponse);
      });

      const req = httpMock.expectOne(apiUrl);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.keys()).toEqual([]);

      req.flush(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK, {
        headers: { ETag: '"123"' },
      });
    });

    it('should return cached minor creditor account history data on repeated unfiltered calls', () => {
      const account_id = 77;
      const apiUrl = `${OPAL_FINES_PATHS.minorCreditorAccounts}/${account_id}/history`;

      service.getMinorCreditorAccountHistoryAndNotesTabData(account_id).subscribe();

      const req = httpMock.expectOne(apiUrl);
      req.flush(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK);

      service.getMinorCreditorAccountHistoryAndNotesTabData(account_id).subscribe((response) => {
        expect(response).toEqual(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK);
      });

      httpMock.expectNone(apiUrl);
    });

    it('should send a GET request to minor creditor account history with filter query params', () => {
      const account_id = 77;
      const apiUrl = `${OPAL_FINES_PATHS.minorCreditorAccounts}/${account_id}/history`;

      service
        .getMinorCreditorAccountHistoryAndNotesTabData(
          account_id,
          OPAL_FINES_MINOR_CREDITOR_ACCOUNT_HISTORY_PARAMS_MOCK,
        )
        .subscribe((response) => {
          expect(response).toEqual(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK);
        });

      const req = httpMock.expectOne((request) => request.url === apiUrl);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('dateFrom')).toBe(OPAL_FINES_MINOR_CREDITOR_ACCOUNT_HISTORY_PARAMS_MOCK.dateFrom);
      expect(req.request.params.get('dateTo')).toBe(OPAL_FINES_MINOR_CREDITOR_ACCOUNT_HISTORY_PARAMS_MOCK.dateTo);
      expect(req.request.params.get('itemTypes')).toBe(OPAL_FINES_MINOR_CREDITOR_ACCOUNT_HISTORY_PARAMS_MOCK.itemTypes);

      req.flush(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK);
    });
  });

  describe('updateMinorCreditorAccount', () => {
    it('should send a PATCH request with If-Match and Business-Unit-Id headers when provided', () => {
      const accountId = 99000000000800;
      const payload = OPAL_FINES_MINOR_CREDITOR_UPDATE_PAYLOAD_MOCK;
      const version = 'v1';
      const businessUnitId = '77';
      const expectedUrl = `${OPAL_FINES_PATHS.minorCreditorAccounts}/${accountId}`;

      service.updateMinorCreditorAccount(accountId, payload, version, businessUnitId).subscribe((response) => {
        expect(response).toEqual(payload);
      });

      const req = httpMock.expectOne(expectedUrl);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(payload);
      expect(req.request.headers.get('If-Match')).toBe(version);
      expect(req.request.headers.get('Business-Unit-Id')).toBe(businessUnitId);

      req.flush(payload);
    });

    it('should send a PATCH request without optional headers when values are not provided', () => {
      const accountId = 99000000000800;
      const payload = OPAL_FINES_MINOR_CREDITOR_UPDATE_PAYLOAD_MOCK;
      const version = '';
      const expectedUrl = `${OPAL_FINES_PATHS.minorCreditorAccounts}/${accountId}`;

      service.updateMinorCreditorAccount(accountId, payload, version).subscribe((response) => {
        expect(response).toEqual(payload);
      });

      const req = httpMock.expectOne(expectedUrl);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(payload);
      expect(req.request.headers.has('If-Match')).toBe(false);
      expect(req.request.headers.has('Business-Unit-Id')).toBe(false);

      req.flush(payload);
    });
  });
});

describe('Opal Fines reads and writes with the app HTTP error interceptor', () => {
  let service: OpalFines;
  let http: HttpTestingController;
  let router: { navigate: ReturnType<typeof vi.fn> };
  let globalStore: { setBannerError: ReturnType<typeof vi.fn>; resetBannerError: ReturnType<typeof vi.fn> };
  const url = '/opal-fines-service/defendant-accounts/141/alternate-payment-references/11';

  beforeEach(() => {
    router = { navigate: vi.fn().mockResolvedValue(true) };
    globalStore = { setBannerError: vi.fn(), resetBannerError: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([appHttpErrorInterceptor, httpRetryInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
        { provide: GlobalStore, useValue: globalStore },
        { provide: AppInsightsService, useValue: { logException: vi.fn() } },
      ],
    });
    service = TestBed.inject(OpalFines);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('retains the standard concurrency error redirect for a stale account version', () => {
    const next = vi.fn();
    const error = vi.fn();
    service.deleteApr(141, 11, '"7"').subscribe({ next, error });

    http
      .expectOne(url)
      .flush({ status: 409, title: 'Conflict', retriable: false }, { status: 409, statusText: 'Conflict' });

    expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/error/concurrency-failure']);
    expect(globalStore.setBannerError).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledOnce();
    http.expectNone(url);
  });

  it('retains the global banner for a transient processing failure without replaying the deletion', () => {
    const error = vi.fn();
    service.deleteApr(141, 11, '"7"').subscribe({ error });

    http
      .expectOne(url)
      .flush(
        { status: 503, title: 'Test failure', detail: 'Test unavailable', retriable: true },
        { status: 503, statusText: 'Service unavailable' },
      );

    expect(globalStore.setBannerError).toHaveBeenCalledWith(
      expect.objectContaining({ error: true, title: 'Test failure', message: 'Test unavailable' }),
    );
    expect(router.navigate).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledOnce();
    http.expectNone(url);
  });

  it('retains the technical error redirect for an unexpected non-retriable failure', () => {
    const error = vi.fn();
    service.deleteApr(141, 11, '"7"').subscribe({ error });

    http
      .expectOne(url)
      .flush(
        { status: 500, title: 'Test failure', retriable: false },
        { status: 500, statusText: 'Internal server error' },
      );

    expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/error/internal-server'], {
      state: { operationId: null },
    });
    expect(error).toHaveBeenCalledOnce();
    http.expectNone(url);
  });

  const errorBody = { status: 404, retriable: false };
  const errorStatus = { status: 404, statusText: 'Not found' };
  const localErrors = { handleErrorsLocally: true };
  const headerUrl = '/opal-fines-service/defendant-accounts/77/header-summary';
  const partyUrl = '/opal-fines-service/defendant-accounts/77/defendant-account-parties/11';
  const resultUrl = '/opal-fines-service/results/COLLO?include_welsh=true';

  it('lets Add enforcement handle header, party and result errors without global navigation or banners', () => {
    const error = vi.fn();
    service.getDefendantAccountHeadingData(77, localErrors).subscribe({ error });
    service.getDefendantAccountParty(77, '11', localErrors).subscribe({ error });
    service.getResult('COLLO', true, { ...localErrors, includeWelsh: true }).subscribe({ error });

    for (const url of [headerUrl, partyUrl, resultUrl]) {
      http.expectOne(url).flush(errorBody, errorStatus);
    }

    expect(error).toHaveBeenCalledTimes(3);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(globalStore.setBannerError).not.toHaveBeenCalled();
  });

  it('retains global error handling for standard consumers of the same party and result', () => {
    const error = vi.fn();
    const localParty = service.getDefendantAccountParty(77, '11', localErrors);
    const localResult = service.getResult('COLLO', false, { ...localErrors, includeWelsh: true });
    const standardParty = service.getDefendantAccountParty(77, '11');
    const standardResult = service.getResult('COLLO', false, { includeWelsh: true });

    expect(standardParty).not.toBe(localParty);
    expect(standardResult).not.toBe(localResult);
    standardParty.subscribe({ error });
    standardResult.subscribe({ error });
    http.expectOne(partyUrl).flush(errorBody, errorStatus);
    http.expectOne(resultUrl).flush(errorBody, errorStatus);

    expect(error).toHaveBeenCalledTimes(2);
    expect(router.navigate).toHaveBeenCalledTimes(2);
    expect(router.navigate).toHaveBeenCalledWith(['/error/internal-server'], { state: { operationId: null } });
  });
});
