import { IOpalFinesSuspenseItemSummary } from './interfaces/opal-fines-suspense-item-summary.interface';
import { IOpalFinesDefendantAccountMaster } from './interfaces/opal-fines-defendant-account-master.interface';
import { IOpalFinesAprPayload } from './interfaces/opal-fines-apr-payload.interface';
import { IOpalFinesSourceMapping } from './interfaces/opal-fines-source-mapping.interface';
import { IOpalFinesMapping } from './interfaces/opal-fines-mapping.interface';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { withHttpRetry } from '@hmcts/opal-frontend-common/interceptors/http-retry';

import { IOpalFinesBusinessUnit } from '@services/fines/opal-fines-service/interfaces/opal-fines-business-unit.interface';
import { IOpalFinesBusinessUnitNonSnakeCase } from '@services/fines/opal-fines-service/interfaces/opal-fines-business-unit-non-snake-case.interface';
import { IOpalFinesBusinessUnitOutstandingAutoPaymentCounts } from '@services/fines/opal-fines-service/interfaces/opal-fines-business-unit-outstanding-auto-payment-counts.interface';
import { IOpalFinesBusinessUnitRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-business-unit-ref-data.interface';
import { IOpalFinesCourt } from '@services/fines/opal-fines-service/interfaces/opal-fines-court.interface';
import { IOpalFinesCourtRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-court-ref-data.interface';
import { IOpalFinesCourtFeesResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-court-fees.interface';
import { IOpalFinesProsecutor } from '@services/fines/opal-fines-service/interfaces/opal-fines-prosecutor.interface';
import { IOpalFinesProsecutorRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-prosecutor-ref-data.interface';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IS_LEGACY_MODE_FEATURE_FLAG } from '@app/flows/fines/constants/environment-feature-flags.constant';
import { IOpalFinesLocalJusticeArea } from '@services/fines/opal-fines-service/interfaces/opal-fines-local-justice-area.interface';
import { IOpalFinesLocalJusticeAreaRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-local-justice-area-ref-data.interface';

import { map, Observable, shareReplay, tap } from 'rxjs';
import { IOpalFinesOffencesNonSnakeCase } from './interfaces/opal-fines-offences-non-snake-case.interface';
import { IOpalFinesOffencesRefData } from './interfaces/opal-fines-offences-ref-data.interface';
import { IOpalFinesResults } from './interfaces/opal-fines-results.interface';
import { IOpalFinesResultsRefData } from './interfaces/opal-fines-results-ref-data.interface';
import { IOpalFinesMajorCreditor } from './interfaces/opal-fines-major-creditor.interface';
import { IOpalFinesMajorCreditorRefData } from './interfaces/opal-fines-major-creditor-ref-data.interface';
import { IFinesMacAddAccountPayload } from '../../fines-mac/services/fines-mac-payload/interfaces/fines-mac-payload-add-account.interfaces';
import { IFinesMacAddAccountRequestPayload } from '../../fines-mac/services/fines-mac-payload/interfaces/fines-mac-payload-add-account-request.interface';
import { IFinesMacReplaceAccountRequestPayload } from '../../fines-mac/services/fines-mac-payload/interfaces/fines-mac-payload-replace-account-request.interface';
import { IOpalFinesDraftAccountsResponse } from './interfaces/opal-fines-draft-account-data.interface';
import { IOpalFinesDraftAccountParams } from './interfaces/opal-fines-draft-account-params.interface';
import { IOpalFinesSearchOffencesParams } from './interfaces/opal-fines-search-offences-params.interface';
import { IOpalFinesSearchOffencesData } from './interfaces/opal-fines-search-offences.interface';
import { IOpalFinesAccountDefendantDetailsHeader } from '../../fines-acc/fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { IOpalFinesAccountDefendantAtAGlance } from './interfaces/opal-fines-account-defendant-at-a-glance.interface';
import { IOpalFinesUpdateDefendantAccountPayload } from './interfaces/opal-fines-update-defendant-account.interface';
import { IOpalFinesUpdateDefendantAccountResponse } from './interfaces/opal-fines-update-defendant-account-response.interface';
import { IOpalFinesAccountDefendantAccountParty } from './interfaces/opal-fines-account-defendant-account-party.interface';
import { IOpalFinesAccountDefendantAccountPartyPayload } from './interfaces/opal-fines-account-defendant-account-party-payload.interface';
import { IOpalFinesAccountPartyDetails } from './interfaces/opal-fines-account-party-details.interface';
import { IOpalFinesAccountDefendantDetailsEnforcementTabRefData } from './interfaces/opal-fines-account-defendant-details-enforcement-tab-ref-data.interface';
import { IOpalFinesAccountDefendantDetailsHistoryAndNotesTabRefData } from './interfaces/opal-fines-account-defendant-details-history-and-notes-tab-ref-data.interface';
import { IOpalFinesDefendantAccountHistoryParams } from './interfaces/opal-fines-defendant-account-history-params.interface';
import { IOpalFinesAccountMinorCreditorDetailsHistoryAndNotesTabRefData } from './interfaces/opal-fines-account-minor-creditor-details-history-and-notes-tab-ref-data.interface';
import { IOpalFinesMinorCreditorAccountHistoryParams } from './interfaces/opal-fines-minor-creditor-account-history-params.interface';
import { IOpalFinesAccountMajorCreditorDetailsHistoryAndNotesTabRefData } from './interfaces/opal-fines-account-major-creditor-details-history-and-notes-tab-ref-data.interface';
import { IOpalFinesMajorCreditorAccountHistoryParams } from './interfaces/opal-fines-major-creditor-account-history-params.interface';
import { IOpalFinesAmendPaymentTermsPayload } from './interfaces/opal-fines-amend-payment-terms-payload.interface';
import { IOpalFinesAccountDefendantDetailsImpositionsTabRefData } from './interfaces/opal-fines-account-defendant-details-impositions-tab-ref-data.interface';
import { IOpalFinesAddNotePayload } from './interfaces/opal-fines-add-note.interface';
import { IOpalFinesAddNoteResponse } from './interfaces/opal-fines-add-note-response.interface';
import { IOpalFinesDefendantAccountResponse } from './interfaces/opal-fines-defendant-account-response.interface';
import { IOpalFinesDefendantAccountSearchParams } from './interfaces/opal-fines-defendant-account-search-params.interface';
import { IOpalFinesMinorCreditorAccountsResponse } from './interfaces/opal-fines-minor-creditors-accounts.interface';
import { IOpalFinesCreditorAccountsSearchParams } from './interfaces/opal-fines-creditor-accounts-search-params.interface';
import { IOpalFinesAccountDefendantDetailsPaymentTermsLatest } from './interfaces/opal-fines-account-defendant-details-payment-terms-latest.interface';
import { OPAL_FINES_CACHE_DEFAULTS } from './constants/opal-fines-cache-defaults.constant';
import { IOpalFinesCache } from './interfaces/opal-fines-cache.interface';
import { IOpalFinesAccountDefendantDetailsFixedPenaltyTabRefData } from './interfaces/opal-fines-account-defendant-details-fixed-penalty-tab-ref-data.interface';
import { IOpalFinesResultRefData } from './interfaces/opal-fines-result-ref-data.interface';
import { IOpalFinesAccountMinorCreditorDetailsHeader } from '../../fines-acc/fines-acc-minor-creditor-details/interfaces/fines-acc-minor-creditor-details-header.interface';
import { IOpalFinesAccountRequestPaymentCardResponse } from './interfaces/opal-fines-account-request-payment-card-response.interface';
import { IOpalFinesAccountMinorCreditorAtAGlance } from './interfaces/opal-fines-account-minor-creditor-at-a-glance.interface';
import { IOpalFinesResultsParams } from './interfaces/opal-fines-results-params.interface';
import { IOpalFinesEnforcersRefData } from './interfaces/opal-fines-enforcers-ref-data.interface';
import { IOpalFinesEnforcer } from './interfaces/opal-fines-enforcer.interface';
import { IOpalFinesUpdateMinorCreditorAccountPayload } from './interfaces/opal-fines-update-minor-creditor-account-payload.interface';
import { IOpalFinesAddEnforcementActionPayload } from './interfaces/opal-fines-add-enforcement-action-payload.interface';
import { IOpalFinesRemoveEnforcementHoldPayload } from './interfaces/opal-fines-remove-enforcement-hold-payload.interface';
import { IOpalFinesAccountMinorCreditorCreditor } from './interfaces/opal-fines-account-minor-creditor-creditor.interface';
import { IOpalFinesDraftAccountPatchRequestPayload } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-patch-request-payload.interface';
import { IOpalFinesDeleteDefendantAccountPartyPayload } from './interfaces/opal-fines-delete-defendant-account-party-payload.interface';
import { IOpalFinesCentralFund } from './interfaces/opal-fines-account-central-fund.interface';
import { IOpalFinesAccountMajorCreditorDetailsHeader } from '../../fines-acc/fines-acc-major-creditor-details/interfaces/fines-acc-major-creditor-details-header.interface';
import { IOpalFinesAccountMajorCreditorAtAGlance } from './interfaces/opal-fines-account-major-creditor-at-a-glance.interface';
import { IOpalFinesAccountDefendantDetailsConsolidatedAccount } from './interfaces/opal-fines-account-defendant-account-consolidated-account.interface';
import { IOpalFinesAccountDefendantDetailsConsolidatedAccounts } from './interfaces/opal-fines-account-defendant-account-consolidated-accounts.interface';
import { IOpalFinesReport } from './interfaces/opal-fines-report.interface';
import { IOpalFinesReportInstancesParams } from './interfaces/opal-fines-report-instances-params.interface';
import { IOpalFinesReportInstancesResponse } from './interfaces/opal-fines-report-instances-response.interface';
import { IOpalFinesAllocateTillsRequest } from './interfaces/opal-fines-allocate-tills-request.interface';
import { IOpalFinesTillsParams } from './interfaces/opal-fines-tills-params.interface';
import { IOpalFinesTillsResponse } from './interfaces/opal-fines-tills-response.interface';
import { IOpalFinesInterfaceJobsSummaryParams } from './interfaces/opal-fines-interface-jobs-summary-params.interface';
import { IOpalFinesInterfaceJobsSummaryResponse } from './interfaces/opal-fines-interface-jobs-summary-response.interface';
import { IOpalFinesProcessInterfaceJobsPayload } from './interfaces/opal-fines-process-interface-jobs-payload.interface';
import { IOpalFinesApr } from './interfaces/opal-fines-apr.interface';
import { IOpalFinesAprResponse } from './interfaces/opal-fines-apr-response.interface';
import { IOpalFinesAprsResponse } from './interfaces/opal-fines-aprs-response.interface';
import { IOpalFinesEnforcementAccountTypesResponse } from './interfaces/opal-fines-enforcement-account-types-response.interface';
import { IOpalFinesEnforcementAccountTypeUpdate } from './interfaces/opal-fines-enforcement-account-type-update.interface';

const SAFE_READ_RETRY_POLICY = {
  retryCount: 1,
  delayMs: 0,
} as const;

@Injectable({
  providedIn: 'root',
})
export class OpalFines {
  private readonly http = inject(HttpClient);
  private readonly globalStore = inject(GlobalStore);

  private cache = structuredClone(OPAL_FINES_CACHE_DEFAULTS);

  private readonly PARAM_BUSINESS_UNIT = 'business_unit';
  private readonly PARAM_STATUS = 'status';
  private readonly PARAM_SUBMITTED_BY = 'submitted_by';
  private readonly PARAM_NOT_SUBMITTED_BY = 'not_submitted_by';
  private readonly PARAM_ACCOUNT_STATUS_DATE_FROM = 'account_status_date_from';
  private readonly PARAM_ACCOUNT_STATUS_DATE_TO = 'account_status_date_to';
  private readonly PARAM_FROM_DATE = 'from_date';
  private readonly PARAM_TO_DATE = 'to_date';
  private readonly PARAM_BUSINESS_UNITS = 'business_units';
  private readonly PARAM_USER_ID = 'user_id';
  private readonly PARAM_REPORT_ID = 'report_id';
  private readonly PARAM_BUSINESS_UNIT_IDS = 'business_unit_ids';
  private readonly PARAM_STATUSES = 'statuses';
  private readonly PARAM_AUTO_PAYMENTS = 'auto_payments';
  private readonly PARAM_COMPLETED_DATE_FROM = 'completed_date_from';
  private readonly PARAM_COMPLETED_DATE_TO = 'completed_date_to';
  private readonly PARAM_INTERFACE_NAME = 'interface_name';

  private retrySafeReadOptions() {
    return { context: withHttpRetry(SAFE_READ_RETRY_POLICY) };
  }

  private withRetrySafeReadOptions<TOptions extends object>(
    options: TOptions,
  ): TOptions & ReturnType<typeof this.retrySafeReadOptions> {
    return {
      ...options,
      ...this.retrySafeReadOptions(),
    };
  }

  /**
   * Appends an array of values to the given HttpParams object under the specified key.
   *
   * @param params - The HttpParams object to which the values will be appended.
   * @param key - The key under which the values will be appended.
   * @param values - An optional array of string or number values to be appended.
   * @returns The updated HttpParams object with the appended values.
   */
  private appendArrayParams(params: HttpParams, key: string, values?: (string | number)[]): HttpParams {
    if (values) {
      for (const value of values) {
        params = params.append(key, value.toString());
      }
    }
    return params;
  }

  /**
   * Builds retry-safe HTTP response options for history reads and appends any defined query params.
   *
   * @param params - Optional history query params to add to the request.
   * @returns HTTP options configured for safe-read retries.
   */
  private buildHistoryReadOptions(params?: Record<string, string>): {
    observe: 'response';
    params?: Record<string, string>;
    context: ReturnType<typeof withHttpRetry>;
  } {
    const options: {
      observe: 'response';
      params?: Record<string, string>;
      context: ReturnType<typeof withHttpRetry>;
    } = this.withRetrySafeReadOptions({ observe: 'response' as const });

    if (params) {
      options.params = params;
    }

    return options;
  }

  /**
   * Generates a unique cache key string for draft accounts based on the provided filter parameters.
   * The key is created by serializing a normalized object containing sorted arrays of filter values,
   * ensuring consistent key generation regardless of input order.
   *
   * @param filters - The filter parameters used to generate the cache key, including business unit IDs,
   *                  statuses, submittedBy, and notSubmittedBy arrays.
   * @returns A string representing the unique cache key for the given filter parameters.
   */
  private generateDraftAccountsCacheKey(filters: IOpalFinesDraftAccountParams): string {
    return JSON.stringify({
      businessUnitIds: [...(filters.businessUnitIds ?? [])].sort((a, b) => a - b),
      statuses: [...(filters.statuses ?? [])].sort((a, b) => a.localeCompare(b)),
      submittedBy: [...(filters.submittedBy ?? [])].sort((a, b) => a.localeCompare(b)),
      notSubmittedBy: [...(filters.notSubmittedBy ?? [])].sort((a, b) => a.localeCompare(b)),
    });
  }

  /**
   * Extracts the ETag version from the provided HTTP response headers.
   *
   * Attempts to retrieve the value of the 'ETag' or 'Etag' header from the given headers object.
   * Returns the ETag value as a string if present, or `null` if the header is not found.
   *
   * @param headers - The HTTP response headers from which to extract the ETag.
   * @returns The ETag value as a string, or `null` if not present.
   */
  private extractEtagVersion(headers: HttpResponse<unknown>['headers']): string | null {
    const etag = headers.get('ETag') ?? headers.get('Etag');
    if (!etag) return null;
    return etag;
  }

  /**
   * Builds an HTTP headers object containing the `If-Match` header if a version is provided.
   *
   * @param version - The version string to be used as the value for the `If-Match` header.
   * @returns An object with a `headers` property containing the `If-Match` header if the version is defined; otherwise, an empty object.
   */
  private buildIfMatchHeader(version: string): {
    headers?: { [header: string]: string };
  } {
    if (version !== undefined && version !== null) {
      return { headers: { 'If-Match': version } };
    }
    return {};
  }

  /**
   * Clears multiple cache items.
   *
   * @param cacheKeys - The cache keys to clear.
   * @param nestedKey - An optional specific key within each cache item to be deleted.
   */
  private clearCaches(cacheKeys: (keyof IOpalFinesCache)[], nestedKey?: string): void {
    cacheKeys.forEach((cacheKey) => this.clearCache(cacheKey, nestedKey));
  }

  /**
   * Clears reference data caches to force fresh fetches.
   */
  private clearReferenceDataCaches(): void {
    const referenceCaches: (keyof IOpalFinesCache)[] = [
      'sourceMappingsCache$',
      'courtRefDataCache$',
      'businessUnitsCache$',
      'businessUnitsPermissionCache$',
      'localJusticeAreasCache$',
      'localJusticeAreasLjaTypeCache$',
      'resultsCache$',
      'resultCache$',
      'offenceCodesCache$',
      'majorCreditorsCache$',
      'prosecutorDataCache$',
      'reportsCache$',
      'enforcementAccountTypesCache$',
    ];

    this.clearCaches(referenceCaches);
  }

  /**
   * Builds HTTP query parameters for retrieving report instances.
   *
   * @param params - Report instance query parameters.
   * @returns The HTTP query parameters for the request.
   */
  private getReportInstancesParams(params: IOpalFinesReportInstancesParams): HttpParams {
    let httpParams = new HttpParams();

    if (params.from_date) {
      httpParams = httpParams.set(this.PARAM_FROM_DATE, params.from_date);
    }

    if (params.to_date) {
      httpParams = httpParams.set(this.PARAM_TO_DATE, params.to_date);
    }

    if (params.report_id !== undefined && params.report_id !== null) {
      httpParams = httpParams.set(this.PARAM_REPORT_ID, params.report_id.toString());
    }

    if (params.user_id !== undefined && params.user_id !== null) {
      httpParams = httpParams.set(this.PARAM_USER_ID, params.user_id.toString());
    }

    httpParams = this.appendArrayParams(httpParams, this.PARAM_BUSINESS_UNITS, params.business_units);

    return httpParams;
  }

  /**
   * Builds HTTP query parameters for retrieving interface job summaries.
   *
   * Array filters are serialized as comma-separated values to match the endpoint contract.
   *
   * @param params - Interface job summary query parameters.
   * @returns The HTTP query parameters for the request.
   */
  private getInterfaceJobsSummaryParams(params: IOpalFinesInterfaceJobsSummaryParams): HttpParams {
    let httpParams = new HttpParams().set(this.PARAM_BUSINESS_UNIT_IDS, params.business_unit_ids.join(','));

    if (params.statuses?.length) {
      httpParams = httpParams.set(this.PARAM_STATUSES, params.statuses.join(','));
    }

    if (params.completed_date_from) {
      httpParams = httpParams.set(this.PARAM_COMPLETED_DATE_FROM, params.completed_date_from);
    }

    if (params.completed_date_to) {
      httpParams = httpParams.set(this.PARAM_COMPLETED_DATE_TO, params.completed_date_to);
    }

    if (params.interface_name) {
      httpParams = httpParams.set(this.PARAM_INTERFACE_NAME, params.interface_name);
    }

    return httpParams;
  }

  /** Loads court fee reference data for a business unit. */
  public getCourtFees(businessUnitId: number): Observable<IOpalFinesCourtFeesResponse> {
    return this.http.get<IOpalFinesCourtFeesResponse>(OPAL_FINES_PATHS.courtFees, {
      params: { business_unit_id: businessUnitId.toString() },
      ...this.retrySafeReadOptions(),
    });
  }

  /**
   * Retrieves the court data for a specific business unit.
   * If the court data is not already cached, it makes an HTTP request to fetch the data and caches it for future use.
   * @param business_unit - The business unit for which to retrieve the court data.
   * @returns An Observable that emits the court data for the specified business unit.
   */
  public getCourts(business_unit: number): Observable<IOpalFinesCourtRefData> {
    if (!this.cache.courtRefDataCache$[business_unit]) {
      this.cache.courtRefDataCache$[business_unit] = this.http
        .get<IOpalFinesCourtRefData>(
          OPAL_FINES_PATHS.courtRefData,
          this.withRetrySafeReadOptions({ params: { business_unit } }),
        )
        .pipe(shareReplay(1));
    }

    return this.cache.courtRefDataCache$[business_unit];
  }

  /**
   * Returns the pretty name of a court.
   * @param court - The court object.
   * @returns The pretty name of the court.
   */
  public getCourtPrettyName(court: IOpalFinesCourt): string {
    return `${court.name} (${court.court_code})`;
  }

  /**
   * Returns the pretty name of a prosecutor.
   * @param prosecutor - The prosecutor object.
   * @returns The pretty name of the prosecutor.
   */
  public getProsecutorPrettyName(prosecutor: IOpalFinesProsecutor): string {
    return `${prosecutor.name} (${prosecutor.prosecutor_code ?? prosecutor.prosecutor_id})`;
  }

  /**
   * Retrieves business unit reference data based on the specified permission.
   *
   * This method caches the business unit data for each permission type to avoid
   * making multiple HTTP requests for the same data. Permissions are cached
   * separately to account for different permission types such as
   * `ACCOUNT_ENQUIRY`, `ACCOUNT_ENQUIRY_NOTES`, and `CREATE_MANAGE_DRAFT_ACCOUNTS`.
   *
   * @param permission - The permission type for which to retrieve business unit data.
   * @returns An `Observable` emitting the business unit reference data associated with the given permission.
   */
  public getBusinessUnitsByPermission(permission: string): Observable<IOpalFinesBusinessUnitRefData> {
    // Business units are cached to prevent multiple requests for the same data.
    // We can have multiple permission types so we need to cache them separately.
    // e.g. ACCOUNT_ENQUIRY, ACCOUNT_ENQUIRY_NOTES, CREATE_MANAGE_DRAFT_ACCOUNTS
    if (!this.cache.businessUnitsPermissionCache$[permission]) {
      this.cache.businessUnitsPermissionCache$[permission] = this.http
        .get<IOpalFinesBusinessUnitRefData>(
          OPAL_FINES_PATHS.businessUnitRefData,
          this.withRetrySafeReadOptions({ params: { permission } }),
        )
        .pipe(shareReplay(1));
    }

    return this.cache.businessUnitsPermissionCache$[permission];
  }

  /**
   * Retrieves the business unit reference data as an observable.
   *
   * This method caches the HTTP response to avoid redundant network requests.
   * If the cache is empty, it performs an HTTP GET request to fetch the data
   * from the `OPAL_FINES_PATHS.businessUnitRefData` endpoint and shares the
   * result among subscribers using `shareReplay(1)`.
   *
   * @returns An observable of `IOpalFinesBusinessUnitRefData` containing the
   *          business unit reference data.
   */
  public getBusinessUnits(): Observable<IOpalFinesBusinessUnitRefData> {
    this.cache.businessUnitsCache$ ??= this.http
      .get<IOpalFinesBusinessUnitRefData>(OPAL_FINES_PATHS.businessUnitRefData, this.retrySafeReadOptions())
      .pipe(shareReplay(1));

    return this.cache.businessUnitsCache$;
  }

  /**
   * Retrieves national auto-enforcement thresholds, sharing the request and replaying its successful response across subscribers.
   * Cancels a pending request when its last subscriber leaves; completed responses remain cached.
   * Clearing enforcementAccountTypesCache$ makes the next call fetch fresh data.
   * @returns A shared observable containing the low (L) and high (H) enforcement path records.
   */
  public getEnforcementAccountTypes(): Observable<IOpalFinesEnforcementAccountTypesResponse> {
    this.cache.enforcementAccountTypesCache$ ??= this.http
      .get<IOpalFinesEnforcementAccountTypesResponse>(
        OPAL_FINES_PATHS.enforcementAccountTypes,
        this.retrySafeReadOptions(),
      )
      .pipe(shareReplay({ bufferSize: 1, refCount: true }));

    return this.cache.enforcementAccountTypesCache$;
  }

  /**
   * Saves enforcement path thresholds and clears the account types cache after a successful response.
   * The mutation is not automatically retried; failed requests leave the cached thresholds available.
   * @param payload - Updated minimum balances with each path's own ID and version.
   * @returns The updated enforcement account types, propagating any API error to the subscriber.
   */
  public updateEnforcementAccountTypes(
    payload: IOpalFinesEnforcementAccountTypeUpdate[],
  ): Observable<IOpalFinesEnforcementAccountTypesResponse> {
    return this.http
      .patch<IOpalFinesEnforcementAccountTypesResponse>(OPAL_FINES_PATHS.enforcementAccountTypes, payload)
      .pipe(tap(() => this.clearCache('enforcementAccountTypesCache$')));
  }

  /**
   * Looks up the user-facing reference within a BU. Keep the reference as text
   * to avoid numeric precision loss; search forms remove leading zeroes before submission.
   * Cached by BU/reference until a new search or journey exit clears it.
   *
   * @param businessUnitId - The selected business unit in which to look up the item.
   * @param reference - The user-entered suspense reference, preserved as text and URL-encoded for the request.
   * @returns An observable of the item summary, or an empty summary on HTTP 200 when no item matches.
   */
  public getSuspenseItemSummary(businessUnitId: number, reference: string): Observable<IOpalFinesSuspenseItemSummary> {
    const url = `${OPAL_FINES_PATHS.suspenseAccounts}/${businessUnitId}/suspense-items/${encodeURIComponent(reference)}/summary`;
    this.cache.suspenseItemSummaryCache$[url] ??= this.http
      .get<IOpalFinesSuspenseItemSummary>(url, this.retrySafeReadOptions())
      .pipe(shareReplay({ bufferSize: 1, refCount: true }));
    return this.cache.suspenseItemSummaryCache$[url];
  }

  /**
   * Retrieves outstanding auto payment counts by business unit.
   *
   * Counts are operational data, so this response is not cached.
   *
   * @returns An observable of business units with file and till counts for Automatic Cash Input.
   */
  public getBusinessUnitOutstandingAutoPaymentCounts(): Observable<IOpalFinesBusinessUnitOutstandingAutoPaymentCounts> {
    return this.http.get<IOpalFinesBusinessUnitOutstandingAutoPaymentCounts>(
      OPAL_FINES_PATHS.businessUnitOutstandingAutoPaymentCount,
      this.retrySafeReadOptions(),
    );
  }

  /**
   * Retrieves interface job summaries using the supplied business unit and optional filters.
   *
   * Interface job state is operational data, so this response is not cached.
   *
   * @param params - Business unit, status, completion date, and interface name filters.
   * @returns An observable of matching interface job summaries.
   */
  public getInterfaceJobsSummary(
    params: IOpalFinesInterfaceJobsSummaryParams,
  ): Observable<IOpalFinesInterfaceJobsSummaryResponse> {
    return this.http.get<IOpalFinesInterfaceJobsSummaryResponse>(
      OPAL_FINES_PATHS.interfaceJobsSummary,
      this.withRetrySafeReadOptions({ params: this.getInterfaceJobsSummaryParams(params) }),
    );
  }

  /**
   * Retrieves payment method codes and display names from the mappings endpoint.
   *
   * @returns The payment method mappings supplied by the backend.
   */
  public getMethodOfPaymentMappings(): Observable<IOpalFinesMapping[]> {
    return this.http.get<IOpalFinesMapping[]>(OPAL_FINES_PATHS.methodOfPaymentMappings, this.retrySafeReadOptions());
  }

  /**
   * Retrieves source display names, sharing one request and caching a successful response for the session.
   * Eligible transient failures receive one automatic retry through the safe-read policy.
   * Failed requests can be retried by a later subscriber. Clearing reference caches resets this response.
   *
   * @param forceRefresh Whether to replace the cached response with a new request.
   * @returns The source mapping array supplied by the backend.
   */
  public getSourceMappings(forceRefresh = false): Observable<IOpalFinesSourceMapping[]> {
    if (forceRefresh) this.cache.sourceMappingsCache$ = null;
    this.cache.sourceMappingsCache$ ??= this.http
      .get<IOpalFinesSourceMapping[]>(OPAL_FINES_PATHS.sourceMappings, this.retrySafeReadOptions())
      .pipe(shareReplay({ bufferSize: 1, refCount: false }));

    return this.cache.sourceMappingsCache$;
  }

  /**
   * Starts asynchronous processing for the selected interface jobs.
   *
   * This write request is intentionally not retried because repeating it could queue the same jobs twice.
   *
   * @param payload - Interface jobs and their override-inhibits values.
   * @returns An observable that completes when the jobs have been accepted for processing.
   */
  public processInterfaceJobs(payload: IOpalFinesProcessInterfaceJobsPayload): Observable<void> {
    return this.http.post<void>(OPAL_FINES_PATHS.processInterfaceJobs, payload);
  }

  /**
   * Retrieves report metadata for a report type.
   * Metadata is cached because report configuration is reference-like data.
   *
   * @param reportId - The report type identifier.
   * @returns An observable of report metadata.
   */
  public getReport(reportId: string | number): Observable<IOpalFinesReport> {
    const cacheKey = reportId.toString();

    if (!this.cache.reportsCache$[cacheKey]) {
      this.cache.reportsCache$[cacheKey] = this.http
        .get<IOpalFinesReport>(`${OPAL_FINES_PATHS.reports}/${reportId}`)
        .pipe(shareReplay(1));
    }

    return this.cache.reportsCache$[cacheKey];
  }

  /**
   * Retrieves report instances for a report type, user, and optional filters.
   * This call is intentionally not cached because report generation state changes frequently.
   *
   * @param params - Report instance query parameters.
   * @returns An observable of report instances.
   */
  public getReportInstances(
    params: IOpalFinesReportInstancesParams = {},
  ): Observable<IOpalFinesReportInstancesResponse> {
    return this.http.get<IOpalFinesReportInstancesResponse>(OPAL_FINES_PATHS.reportInstances, {
      params: this.getReportInstancesParams(params),
    });
  }

  /**
   * Retrieves local justice areas reference data from the API.
   * Results are cached to avoid redundant HTTP requests.
   *
   * @param lja_type - Optional filter parameters to retrieve local justice areas by type.
   *                  When provided, results are cached separately per type combination.
   *                  When omitted, returns all local justice areas.
   *
   * @returns An Observable that emits the local justice areas reference data.
   *          The observable is shared and replayed to ensure cached data is reused
   *          across multiple subscriptions.
   *
   * @example
   * // Get all local justice areas
   * this.opalFinesService.getLocalJusticeAreas().subscribe(data => {
   *   console.log(data);
   * });
   *
   * @example
   * // Get local justice areas filtered by type list
   * this.opalFinesService.getLocalJusticeAreas(['type1', 'type2']).subscribe(data => {
   *   console.log(data);
   * });
   */
  public getLocalJusticeAreas(lja_type?: string[]): Observable<IOpalFinesLocalJusticeAreaRefData> {
    const ljaTypes = [...new Set((lja_type ?? []).filter(Boolean))].sort((a, b) => a.localeCompare(b));

    if (ljaTypes.length) {
      const cacheKey = JSON.stringify(ljaTypes);

      if (!this.cache.localJusticeAreasLjaTypeCache$[cacheKey]) {
        this.cache.localJusticeAreasLjaTypeCache$[cacheKey] = this.http
          .get<IOpalFinesLocalJusticeAreaRefData>(OPAL_FINES_PATHS.localJusticeAreaRefData, {
            params: { lja_type: ljaTypes },
            ...this.retrySafeReadOptions(),
          })
          .pipe(shareReplay(1));
      }

      return this.cache.localJusticeAreasLjaTypeCache$[cacheKey];
    }

    this.cache.localJusticeAreasCache$ ??= this.http
      .get<IOpalFinesLocalJusticeAreaRefData>(OPAL_FINES_PATHS.localJusticeAreaRefData, this.retrySafeReadOptions())
      .pipe(shareReplay(1));

    return this.cache.localJusticeAreasCache$;
  }

  /**
   * Returns the pretty name of a local justice area.
   * @param localJusticeArea - The local justice area object.
   * @returns The pretty name of the local justice area.
   */
  public getLocalJusticeAreaPrettyName(localJusticeArea: IOpalFinesLocalJusticeArea): string {
    return `${localJusticeArea.name} (${localJusticeArea.local_justice_area_id})`;
  }

  /**
   * Retrieves the value of a configuration item for a specific business unit.
   * @param businessUnit - The business unit for which to retrieve the configuration item value.
   * @param itemName - The name of the configuration item.
   * @returns The value of the configuration item, or null if the item is not found.
   */
  public getConfigurationItemValue(
    businessUnit: IOpalFinesBusinessUnit | IOpalFinesBusinessUnitNonSnakeCase,
    itemName: string,
  ): string | null {
    if ('configurationItems' in businessUnit === false) {
      return businessUnit.configuration_items.find((item) => item.item_name === itemName)?.item_value ?? null;
    }
    return businessUnit.configurationItems.find((item) => item.itemName === itemName)?.itemValue ?? null;
  }

  /**
   * Retrieves the Opal fines results based on the provided result IDs.
   * @param result_ids - An array of result IDs.
   * @param params - The parameters for fetching the results.
   * @returns An Observable that emits the Opal fines results reference data.
   */
  public getResults(
    result_ids: string[],
    params: IOpalFinesResultsParams | null = null,
  ): Observable<IOpalFinesResultsRefData> {
    const cacheKey = JSON.stringify({
      result_ids,
      params,
    });

    if (!this.cache.resultsCache$[cacheKey]) {
      this.cache.resultsCache$[cacheKey] = this.http
        .get<IOpalFinesResultsRefData>(OPAL_FINES_PATHS.resultsRefData, {
          params: { result_ids, ...params },
          ...this.retrySafeReadOptions(),
        })
        .pipe(shareReplay(1));
    }

    return this.cache.resultsCache$[cacheKey];
  }

  /**
   * Retrieves the Opal fines result based on the provided result ID.
   * @param result_id - Result ID.
   * @param refresh - Whether to refresh the cached data. Defaulted to false.
   * @returns An Observable that emits the Opal fines results reference data.
   */
  public getResult(result_id: string, refresh = false): Observable<IOpalFinesResultRefData> {
    if (refresh) {
      this.clearCache('resultCache$', result_id);
    }
    if (!this.cache.resultCache$[result_id]) {
      this.cache.resultCache$[result_id] = this.http
        .get<IOpalFinesResultRefData>(`${OPAL_FINES_PATHS.resultsRefData}/${result_id}`, this.retrySafeReadOptions())
        .pipe(shareReplay(1));
    }

    return this.cache.resultCache$[result_id];
  }

  /**
   * Returns the pretty name of the result.
   * @param result - The IOpalFinesResults object.
   * @returns The pretty name of the result.
   */
  public getResultPrettyName(result: IOpalFinesResults): string {
    return `${result.result_title} (${result.result_id})`;
  }

  /**
   * Retrieves the offence data for a given CJS code.
   * @param cjsCode - The CJS code for the offence.
   * @returns An Observable that emits the offence data.
   */
  public getOffenceByCjsCode(cjsCode: string): Observable<IOpalFinesOffencesRefData> {
    if (!this.cache.offenceCodesCache$[cjsCode]) {
      this.cache.offenceCodesCache$[cjsCode] = this.http
        .get<IOpalFinesOffencesRefData>(`${OPAL_FINES_PATHS.offencesRefData}?q=${cjsCode}`, this.retrySafeReadOptions())
        .pipe(shareReplay(1));
    }
    return this.cache.offenceCodesCache$[cjsCode];
  }

  /**
   * Retrieves the major creditors for a given business unit.
   * If the major creditors for the specified business unit have already been fetched,
   * it returns the cached result. Otherwise, it makes an HTTP request to fetch the data
   * and caches the result for future use.
   *
   * @param businessUnit - The business unit for which to retrieve the major creditors.
   * @returns An Observable that emits the major creditors data.
   */
  public getMajorCreditors(businessUnit: number): Observable<IOpalFinesMajorCreditorRefData> {
    if (!this.cache.majorCreditorsCache$[businessUnit]) {
      this.cache.majorCreditorsCache$[businessUnit] = this.http
        .get<IOpalFinesMajorCreditorRefData>(
          OPAL_FINES_PATHS.majorCreditorRefData,
          this.withRetrySafeReadOptions({ params: { businessUnit } }),
        )
        .pipe(shareReplay(1));
    }

    return this.cache.majorCreditorsCache$[businessUnit];
  }

  /**
   * Returns the pretty name of a major creditor.
   * @param majorCreditor - The major creditor object.
   * @returns The pretty name of the major creditor.
   */
  public getMajorCreditorPrettyName(majorCreditor: IOpalFinesMajorCreditor): string {
    return majorCreditor.major_creditor_code
      ? `${majorCreditor.name} (${majorCreditor.major_creditor_code})`
      : (majorCreditor.name ?? '');
  }

  /**
   * Sends a POST request to add a draft account payload.
   *
   * @param body - The payload containing the account details to be added.
   * @returns An Observable of the added account payload.
   */
  public postDraftAddAccountPayload(body: IFinesMacAddAccountRequestPayload): Observable<IFinesMacAddAccountPayload> {
    return this.http.post<IFinesMacAddAccountPayload>(OPAL_FINES_PATHS.draftAccounts, body);
  }

  /**
   * Retrieves draft accounts based on the provided filter parameters.
   * Utilizes an internal cache to avoid redundant HTTP requests for the same filter set.
   *
   * @param filters - The filter parameters used to query draft accounts.
   *   - businessUnitIds: Optional array of business unit IDs to filter by.
   *   - statuses: Optional array of statuses to filter by.
   *   - submittedBy: Optional array of user IDs who submitted the accounts.
   *   - notSubmittedBy: Optional array of user IDs who did not submit the accounts.
   * @returns An Observable that emits the response containing the draft accounts matching the filters.
   */
  public getDraftAccounts(filters: IOpalFinesDraftAccountParams): Observable<IOpalFinesDraftAccountsResponse> {
    const cacheKey = this.generateDraftAccountsCacheKey(filters);

    if (!this.cache.draftAccountsCache$[cacheKey]) {
      let params = new HttpParams();

      const filterMapping = {
        [this.PARAM_BUSINESS_UNIT]: filters.businessUnitIds?.filter((id) => id != null),
        [this.PARAM_STATUS]: filters.statuses,
        [this.PARAM_SUBMITTED_BY]: filters.submittedBy,
        [this.PARAM_NOT_SUBMITTED_BY]: filters.notSubmittedBy,
        [this.PARAM_ACCOUNT_STATUS_DATE_FROM]: filters.accountStatusDateFrom,
        [this.PARAM_ACCOUNT_STATUS_DATE_TO]: filters.accountStatusDateTo,
      };

      for (const [key, values] of Object.entries(filterMapping)) {
        params = this.appendArrayParams(
          params,
          key,
          values?.filter((v) => v != null),
        );
      }

      this.cache.draftAccountsCache$[cacheKey] = this.http
        .get<IOpalFinesDraftAccountsResponse>(OPAL_FINES_PATHS.draftAccounts, this.withRetrySafeReadOptions({ params }))
        .pipe(shareReplay(1));
    }

    return this.cache.draftAccountsCache$[cacheKey];
  }

  /**
   * Clears a specific cache item, resetting to default.
   * This method is typically used to remove cached data, ensuring that subsequent operations
   * fetch fresh data or start with a clean state.
   *
   * @param cacheKey - The key of the cache item to be cleared.
   * @param key - An optional specific key within the cache item to be deleted.
   */
  public clearCache(cacheKey: keyof IOpalFinesCache, nestedKey?: string): void {
    if (cacheKey in OPAL_FINES_CACHE_DEFAULTS) {
      if (nestedKey && this.cache[cacheKey]) {
        delete this.cache[cacheKey][nestedKey as keyof (typeof this.cache)[typeof cacheKey]];
      } else {
        /*eslint-disable @typescript-eslint/no-explicit-any */
        this.cache[cacheKey] = structuredClone(OPAL_FINES_CACHE_DEFAULTS as any)[cacheKey];
      }
    }
  }

  /**
   * Clears all cached account detail responses.
   */
  public clearAccountDetailsCache(): void {
    const accountCaches: (keyof IOpalFinesCache)[] = [
      'defendantAccountAtAGlanceCache$',
      'defendantAccountPartyCache$',
      'defendantAccountParentOrGuardianAccountPartyCache$',
      'defendantAccountEnforcementCache$',
      'defendantAccountImpositionsCache$',
      'defendantAccountHistoryAndNotesCache$',
      'defendantAccountPaymentTermsLatestCache$',
      'defendantAccountFixedPenaltyCache$',
      'defendantAccountConsolidatedAccountsCache$',
      'minorCreditorAccountAtAGlanceCache$',
      'minorCreditorAccountCreditorCache$',
      'minorCreditorAccountHistoryAndNotesCache$',
      'majorCreditorAccountAtAGlanceCache$',
      'majorCreditorAccountHistoryAndNotesCache$',
    ];

    this.clearCaches(accountCaches);
  }

  /**
   * Clears all cached draft account responses.
   */
  public clearDraftAccountsCache(): void {
    this.clearCaches(['draftAccountsCache$']);
  }

  /**
   * Clears all caches maintained by this service.
   */
  public clearAllCaches(): void {
    this.clearCache('suspenseItemSummaryCache$');
    this.clearDraftAccountsCache();
    this.clearAccountDetailsCache();
    this.clearReferenceDataCaches();
  }

  /**
   * Retrieves a draft account summary by its ID.
   *
   * @param draftAccountId - The ID of the draft account to retrieve.
   * @returns An Observable that emits the draft account summary.
   */
  public getDraftAccountById(draftAccountId: number): Observable<IFinesMacAddAccountPayload> {
    return this.http
      .get<IFinesMacAddAccountPayload>(`${OPAL_FINES_PATHS.draftAccounts}/${draftAccountId}`, {
        observe: 'response',
        ...this.retrySafeReadOptions(),
      })
      .pipe(
        map((response: HttpResponse<IFinesMacAddAccountPayload>) => {
          const payload = response.body as IFinesMacAddAccountPayload;
          const version = this.extractEtagVersion(response.headers);
          return {
            ...payload,
            version,
          };
        }),
      );
  }

  /**
   * Retrieves a business unit by its ID.
   *
   * @param businessUnitId - The ID of the business unit to retrieve.
   * @returns An Observable that emits the business unit data.
   */
  public getBusinessUnitById(businessUnitId: number): Observable<IOpalFinesBusinessUnitNonSnakeCase> {
    return this.http.get<IOpalFinesBusinessUnitNonSnakeCase>(
      `${OPAL_FINES_PATHS.businessUnitRefData}/${businessUnitId}`,
      this.retrySafeReadOptions(),
    );
  }

  /**
   * Retrieves an offence by its ID.
   *
   * @param {number} offenceId - The ID of the offence to retrieve.
   * @returns {Observable<IOpalFinesOffencesNonSnakeCase>} An observable containing the offence data.
   */
  public getOffenceById(offenceId: number): Observable<IOpalFinesOffencesNonSnakeCase> {
    return this.http.get<IOpalFinesOffencesNonSnakeCase>(
      `${OPAL_FINES_PATHS.offencesRefData}/${offenceId}`,
      this.retrySafeReadOptions(),
    );
  }

  /**
   * Sends a PUT request to update the draft account payload.
   *
   * @param draftAccountId - ID of the draft account to replace.
   * @param body - Replacement account request body.
   * @param version - Version supplied through the If-Match header.
   * @returns An Observable of the updated account payload.
   */
  public putDraftAddAccountPayload(
    draftAccountId: number,
    body: IFinesMacReplaceAccountRequestPayload,
    version: string,
  ): Observable<IFinesMacAddAccountPayload> {
    return this.http.put<IFinesMacAddAccountPayload>(
      `${OPAL_FINES_PATHS.draftAccounts}/${draftAccountId}`,
      body,
      this.buildIfMatchHeader(version),
    );
  }

  /**
   * Searches for offences based on the provided parameters.
   *
   * @param body - The parameters for searching offences, adhering to the `IOpalFinesSearchOffencesParams` interface.
   * @returns An observable that emits the offences reference data, conforming to the `IOpalFinesSearchOffencesData` interface.
   */
  public searchOffences(body: IOpalFinesSearchOffencesParams): Observable<IOpalFinesSearchOffencesData> {
    body.max_results = 100; // Set the maximum number of results to 100
    return this.http.post<IOpalFinesSearchOffencesData>(`${OPAL_FINES_PATHS.searchOffences}`, body);
  }

  /**
   * Sends a PATCH request to update a draft account with the specified payload.
   *
   * @param draftAccountId - The unique identifier of the draft account to update.
   * @param payload - The partial payload containing the fields to update in the draft account.
   * @param version - Version supplied through the If-Match header.
   * @returns An Observable emitting the updated account payload as an `IFinesMacAddAccountPayload`.
   */
  public patchDraftAccountPayload(
    draftAccountId: number,
    payload: IOpalFinesDraftAccountPatchRequestPayload,
    version: string,
  ): Observable<IFinesMacAddAccountPayload> {
    return this.http.patch<IFinesMacAddAccountPayload>(
      `${OPAL_FINES_PATHS.draftAccounts}/${draftAccountId}`,
      payload,
      this.buildIfMatchHeader(version),
    );
  }

  /**
   * Retrieves prosecutor data for a business unit, caching separately for each app mode.
   * This prevents reusing ID-based records after switching to prosecutor codes, or vice versa.
   * @param business_unit - The business unit for which to retrieve the prosecutor data.
   * @returns An Observable that emits the prosecutor data for the specified business unit.
   */
  public getProsecutors(business_unit: number): Observable<IOpalFinesProsecutorRefData> {
    const flags = this.globalStore.featureFlags() as Record<string, unknown>;
    const appMode = flags[IS_LEGACY_MODE_FEATURE_FLAG] === true ? 'legacy' : 'opal';
    const cacheKey = `${appMode}:${business_unit}`;

    if (!this.cache.prosecutorDataCache$[cacheKey]) {
      this.cache.prosecutorDataCache$[cacheKey] = this.http
        .get<IOpalFinesProsecutorRefData>(
          OPAL_FINES_PATHS.prosecutorRefData,
          this.withRetrySafeReadOptions({ params: { business_unit } }),
        )
        .pipe(shareReplay(1));
    }

    return this.cache.prosecutorDataCache$[cacheKey];
  }

  /**
   * Retrieves the prosecutor data for a specific business unit.
   * If the prosecutor data is not already cached, it makes an HTTP request to fetch the data and caches it for future use.
   * @param business_unit - The business unit for which to retrieve the prosecutor data.
   * @returns An Observable that emits the prosecutor data for the specified business unit.
   */
  public getEnforcers(): Observable<IOpalFinesEnforcersRefData> {
    this.cache.enforcersCache$ ??= this.http
      .get<IOpalFinesEnforcersRefData>(OPAL_FINES_PATHS.enforcersRefData, this.retrySafeReadOptions())
      .pipe(shareReplay(1));

    return this.cache.enforcersCache$;
  }

  /**
   * Returns the pretty name of an enforcer.
   * @param enforcer - The enforcer object.
   * @returns The pretty name of the enforcer.
   */
  public getEnforcerPrettyName(enforcer: IOpalFinesEnforcer): string {
    return `${enforcer.name} (${enforcer.enforcer_code})`;
  }

  /**
   * Retrieves defendant at-a-glance details and caches the completed response for subsequent subscribers.
   * Cancels an in-flight request when its last subscriber leaves, allowing a later subscription to retry.
   *
   * @param account_id - The ID of the defendant account.
   * @returns An Observable that emits the defendant account details at a glance.
   */
  public getDefendantAccountAtAGlance(
    account_id: number | string | null,
  ): Observable<IOpalFinesAccountDefendantAtAGlance> {
    if (!this.cache.defendantAccountAtAGlanceCache$) {
      const url = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/at-a-glance`;
      this.cache.defendantAccountAtAGlanceCache$ = this.http
        .get<IOpalFinesAccountDefendantAtAGlance>(url, this.withRetrySafeReadOptions({ observe: 'response' as const }))
        .pipe(
          map((response: HttpResponse<IOpalFinesAccountDefendantAtAGlance>) => {
            const version = this.extractEtagVersion(response.headers);
            const payload = response.body as IOpalFinesAccountDefendantAtAGlance;
            return {
              ...payload,
              version,
            };
          }),
          shareReplay({ bufferSize: 1, refCount: true }),
        );
    }

    return this.cache.defendantAccountAtAGlanceCache$;
  }

  /**
   * Retrieves the defendant account party data.
   * If the account details for the specified tab are not already cached, it makes an HTTP request to fetch the data and caches it for future use.
   *
   * @param account_id - The ID of the defendant account.
   * @param defendant_party_id - The ID of the defendant account party.
   * @returns An Observable that emits the account details at a glance for the specified tab.
   */
  public getDefendantAccountParty(
    account_id: number | null,
    defendant_party_id: string | null,
  ): Observable<IOpalFinesAccountDefendantAccountParty> {
    if (!this.cache.defendantAccountPartyCache$) {
      const url = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/${OPAL_FINES_PATHS.defendantAccountParties}/${defendant_party_id}`;
      this.cache.defendantAccountPartyCache$ = this.http
        .get<IOpalFinesAccountDefendantAccountParty>(
          url,
          this.withRetrySafeReadOptions({ observe: 'response' as const }),
        )
        .pipe(
          map((response: HttpResponse<IOpalFinesAccountDefendantAccountParty>) => {
            const version = this.extractEtagVersion(response.headers);
            const payload = response.body as IOpalFinesAccountDefendantAccountParty;
            return {
              ...payload,
              version,
            };
          }),
          shareReplay(1),
        );
    }
    return this.cache.defendantAccountPartyCache$;
  }

  /**
   * Retrieves the parent/guardian account party data.
   * If the account details for the specified tab are not already cached, it makes an HTTP request to fetch the data and caches it for future use.
   *
   * @param account_id - The ID of the defendant account.
   * @param parent_guardian_party_id - The ID of the parent/guardian account party.
   * @returns An Observable that emits the account details at a glance for the specified tab.
   */
  public getParentOrGuardianAccountParty(
    account_id: number | null,
    party_account_id: string | null,
  ): Observable<IOpalFinesAccountDefendantAccountParty> {
    if (!this.cache.defendantAccountParentOrGuardianAccountPartyCache$) {
      const url = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/${OPAL_FINES_PATHS.defendantAccountParties}/${party_account_id}`;
      this.cache.defendantAccountParentOrGuardianAccountPartyCache$ = this.http
        .get<IOpalFinesAccountDefendantAccountParty>(
          url,
          this.withRetrySafeReadOptions({ observe: 'response' as const }),
        )
        .pipe(
          map((response: HttpResponse<IOpalFinesAccountDefendantAccountParty>) => {
            const version = this.extractEtagVersion(response.headers);
            const payload = response.body as IOpalFinesAccountDefendantAccountParty;
            return {
              ...payload,
              version,
            };
          }),
          shareReplay(1),
        );
    }
    return this.cache.defendantAccountParentOrGuardianAccountPartyCache$;
  }

  /**
   * Retrieves the defendant account fixed penalty details tab data.
   * If the account details for the specified tab are not already cached, it makes an HTTP request to fetch the data and caches it for future use.
   *
   * @param account_id - The ID of the defendant account.
   * @returns An Observable that emits the account's fixed penalty details.
   */
  public getDefendantAccountFixedPenalty(
    account_id: number | null,
  ): Observable<IOpalFinesAccountDefendantDetailsFixedPenaltyTabRefData> {
    if (!this.cache.defendantAccountFixedPenaltyCache$) {
      const url = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/fixed-penalty`;
      this.cache.defendantAccountFixedPenaltyCache$ = this.http
        .get<IOpalFinesAccountDefendantDetailsFixedPenaltyTabRefData>(
          url,
          this.withRetrySafeReadOptions({ observe: 'response' as const }),
        )
        .pipe(
          map((response: HttpResponse<IOpalFinesAccountDefendantDetailsFixedPenaltyTabRefData>) => {
            const version = this.extractEtagVersion(response.headers);
            const payload = response.body as IOpalFinesAccountDefendantDetailsFixedPenaltyTabRefData;
            return {
              ...payload,
              version,
            };
          }),
          shareReplay(1),
        );
    }
    return this.cache.defendantAccountFixedPenaltyCache$;
  }

  /**
   * Retrieves the defendant account details enforcement status.
   * If the account details for the enforcement status are not already cached, it makes an HTTP request to fetch the data and caches it for future use.
   *
   * @param account_id - The ID of the defendant account.
   * @returns An Observable of the defendants enforcement status.
   */
  public getDefendantAccountEnforcementStatus(
    account_id: number | null,
  ): Observable<IOpalFinesAccountDefendantDetailsEnforcementTabRefData> {
    if (!this.cache.defendantAccountEnforcementCache$) {
      const url = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/enforcement-status`;
      this.cache.defendantAccountEnforcementCache$ = this.http
        .get<IOpalFinesAccountDefendantDetailsEnforcementTabRefData>(
          url,
          this.withRetrySafeReadOptions({ observe: 'response' as const }),
        )
        .pipe(
          map((response: HttpResponse<IOpalFinesAccountDefendantDetailsEnforcementTabRefData>) => {
            const version = this.extractEtagVersion(response.headers);
            const payload = response.body as IOpalFinesAccountDefendantDetailsEnforcementTabRefData;
            return {
              ...payload,
              version,
            };
          }),
          shareReplay(1),
        );
    }
    return this.cache.defendantAccountEnforcementCache$;
  }

  /**
   * Retrieves the defendant account details impositions tab data.
   * If the account details for the specified tab are not already cached, it makes an HTTP request to fetch the data and caches it for future use.
   *
   * @param account_id - The ID of the defendant account.
   * @returns An Observable that emits the account impositions for the specified tab.
   */
  public getDefendantAccountImpositionsTabData(
    account_id: number | null,
  ): Observable<IOpalFinesAccountDefendantDetailsImpositionsTabRefData> {
    if (!this.cache.defendantAccountImpositionsCache$) {
      const url = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/impositions`;
      this.cache.defendantAccountImpositionsCache$ = this.http
        .get<IOpalFinesAccountDefendantDetailsImpositionsTabRefData>(
          url,
          this.withRetrySafeReadOptions({ observe: 'response' as const }),
        )
        .pipe(
          map((response: HttpResponse<IOpalFinesAccountDefendantDetailsImpositionsTabRefData>) => {
            const version = this.extractEtagVersion(response.headers);
            const payload = response.body as IOpalFinesAccountDefendantDetailsImpositionsTabRefData;
            return {
              ...payload,
              version,
            };
          }),
          shareReplay(1),
        );
    }

    return this.cache.defendantAccountImpositionsCache$;
  }

  /**
   * Retrieves the defendant account details history and notes tab data.
   * Unfiltered history uses the tab cache. Filtered history always makes a new request with the submitted query params.
   *
   * @param account_id - The ID of the defendant account.
   * @param filterParams - Optional query parameters for filtering account history.
   * @returns An Observable that emits the account history data.
   */
  public getDefendantAccountHistoryAndNotesTabData(
    account_id: number | null,
    filterParams?: IOpalFinesDefendantAccountHistoryParams,
  ): Observable<IOpalFinesAccountDefendantDetailsHistoryAndNotesTabRefData> {
    const url = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/history`;
    const options: {
      observe: 'response';
      params?: Record<string, string>;
    } = this.withRetrySafeReadOptions({ observe: 'response' as const });

    if (filterParams) {
      options.params = Object.fromEntries(
        Object.entries(filterParams).filter(([, value]) => value !== undefined),
      ) as Record<string, string>;
    }

    const request$ = this.http.get<IOpalFinesAccountDefendantDetailsHistoryAndNotesTabRefData>(url, options).pipe(
      map((response: HttpResponse<IOpalFinesAccountDefendantDetailsHistoryAndNotesTabRefData>) => {
        const version = this.extractEtagVersion(response.headers);
        const payload = response.body as IOpalFinesAccountDefendantDetailsHistoryAndNotesTabRefData;
        return {
          ...payload,
          version,
        };
      }),
      shareReplay(1),
    );

    if (filterParams) {
      return request$;
    }

    this.cache.defendantAccountHistoryAndNotesCache$ ??= request$;
    return this.cache.defendantAccountHistoryAndNotesCache$;
  }

  /**
   * Retrieves the defendant account details payment terms latest data.
   * If the account details for the specified tab are not already cached, it makes an HTTP request to fetch the data and caches it for future use.
   *
   * @param account_id - The ID of the defendant account.
   * @param refresh - Whether to refresh the cached data. Defaulted to false.
   * @returns An Observable that emits the account details at a glance for the specified tab.
   */
  public getDefendantAccountPaymentTermsLatest(
    account_id: number | null,
    refresh = false,
  ): Observable<IOpalFinesAccountDefendantDetailsPaymentTermsLatest> {
    if (refresh) {
      this.clearCache('defendantAccountPaymentTermsLatestCache$');
    }
    if (!this.cache.defendantAccountPaymentTermsLatestCache$) {
      const url = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/payment-terms/latest`;
      this.cache.defendantAccountPaymentTermsLatestCache$ = this.http
        .get<IOpalFinesAccountDefendantDetailsPaymentTermsLatest>(
          url,
          this.withRetrySafeReadOptions({ observe: 'response' as const }),
        )
        .pipe(
          map((response: HttpResponse<IOpalFinesAccountDefendantDetailsPaymentTermsLatest>) => {
            const version = this.extractEtagVersion(response.headers);
            const payload = response.body as IOpalFinesAccountDefendantDetailsPaymentTermsLatest;
            return {
              ...payload,
              version,
            };
          }),
          shareReplay(1),
        );
    }
    return this.cache.defendantAccountPaymentTermsLatestCache$;
  }

  /**
   * Sends a PUT request to add payment terms to a defendant account.
   *
   * @param defendantAccountId - The ID of the defendant account to add payment terms to.
   * @param payload - The payment terms payload containing the payment terms data.
   * @param businessUnitId - Optional Business Unit ID header.
   * @param ifMatch - Optional If-Match header for optimistic locking.
   * @returns An Observable of the payment terms response.
   */
  public postDefendantAccountPaymentTerms(
    defendantAccountId: number,
    payload: IOpalFinesAmendPaymentTermsPayload,
    businessUnitId?: string,
    ifMatch?: string,
  ): Observable<IOpalFinesAmendPaymentTermsPayload> {
    const url = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/payment-terms`;

    const headers: Record<string, string> = {};
    if (businessUnitId !== undefined) {
      headers['Business-Unit-Id'] = businessUnitId;
    }
    if (ifMatch) {
      headers['If-Match'] = ifMatch;
    }

    return this.http.post<IOpalFinesAmendPaymentTermsPayload>(url, payload, { headers });
  }

  /**
   * Retrieves the master-account lookup response for a consolidated child without caching it.
   *
   * @param accountId The child account ID, preserving digit strings without numeric conversion.
   * @returns The lookup response; the calling flow validates the returned master ID before using it.
   */
  public getDefendantAccountMaster(accountId: string | number): Observable<IOpalFinesDefendantAccountMaster> {
    return this.http.get<IOpalFinesDefendantAccountMaster>(`${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/master`);
  }

  /**
   * Retrieves the defendant account header data for a specific account ID.
   * This method makes an HTTP GET request to fetch the header summary for the specified defendant account.
   *
   * @param accountId - The unique identifier of the defendant account.
   * @returns An Observable that emits the defendant account header data.
   */
  public getDefendantAccountHeadingData(
    accountId: number | string,
  ): Observable<IOpalFinesAccountDefendantDetailsHeader> {
    const url = `${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/header-summary`;
    return this.http
      .get<IOpalFinesAccountDefendantDetailsHeader>(
        url,
        this.withRetrySafeReadOptions({ observe: 'response' as const }),
      )
      .pipe(
        map((response: HttpResponse<IOpalFinesAccountDefendantDetailsHeader>) => {
          const payload = response.body as IOpalFinesAccountDefendantDetailsHeader;
          const version = this.extractEtagVersion(response.headers);
          return {
            ...payload,
            version,
          };
        }),
      );
  }

  /** Reads APRs together with the defendant-account version used for subsequent writes. */
  public getAprs(accountId: number): Observable<IOpalFinesAprsResponse> {
    return this.http
      .get<
        IOpalFinesApr[]
      >(`${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/alternate-payment-references`, this.withRetrySafeReadOptions({ observe: 'response' as const }))
      .pipe(
        map((response) => ({
          references: response.body ?? [],
          version: this.extractEtagVersion(response.headers),
        })),
      );
  }

  public createApr(
    accountId: number,
    payload: IOpalFinesAprPayload,
    version: string,
  ): Observable<IOpalFinesAprResponse> {
    return this.http
      .post<IOpalFinesApr>(`${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/alternate-payment-references`, payload, {
        observe: 'response',
        headers: { 'If-Match': version },
      })
      .pipe(
        map((response) => ({
          reference: response.body!,
          version: this.extractEtagVersion(response.headers),
        })),
      );
  }

  public updateApr(
    accountId: number,
    referenceId: number,
    payload: IOpalFinesAprPayload,
    version: string,
  ): Observable<IOpalFinesAprResponse> {
    return this.http
      .patch<IOpalFinesApr>(
        `${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/alternate-payment-references/${referenceId}`,
        payload,
        {
          observe: 'response',
          headers: { 'If-Match': version },
        },
      )
      .pipe(
        map((response) => ({
          reference: response.body!,
          version: this.extractEtagVersion(response.headers),
        })),
      );
  }

  /**
   * Adds a note to be associated with a record (Entity).
   * In this instance, the associated record (Entity) will be the Defendant Account.
   *
   * Permission required: 'Account Maintenance' (in the Business Unit that the Defendant Account belongs to).
   *
   * @param payload - The payload containing note details including associated record information,
   *                  note type, note text, and defendant account version for concurrency.
   * @param version - The version string to be used as the value for the `If-Match` header.
   * @param businessUnitId - The business unit identifier to be sent for permission checks.
   * @returns An Observable that emits the created note data.
   */
  public addNote(
    payload: IOpalFinesAddNotePayload,
    version: string,
    businessUnitId: string,
  ): Observable<IOpalFinesAddNoteResponse> {
    return this.http.post<IOpalFinesAddNoteResponse>(OPAL_FINES_PATHS.notes, payload, {
      headers: {
        'If-Match': version,
        'Business-Unit-Id': businessUnitId,
      },
    });
  }

  /**
   * Retrieves defendant account information based on the provided search parameters.
   *
   * @param searchParams - The parameters used to search for defendant accounts.
   * @returns An Observable that emits the response containing defendant account details.
   */
  public getDefendantAccounts(
    searchParams: IOpalFinesDefendantAccountSearchParams,
  ): Observable<IOpalFinesDefendantAccountResponse> {
    return this.http.post<IOpalFinesDefendantAccountResponse>(
      `${OPAL_FINES_PATHS.searchDefendantAccounts}`,
      searchParams,
    );
  }

  /**
   * Retrieves a list of minor creditor accounts based on the provided search parameters.
   *
   * @param searchParams - The parameters used to filter and search for minor creditor accounts.
   * @returns An Observable that emits the response containing the minor creditor accounts.
   */
  public getMinorCreditorAccounts(
    searchParams: IOpalFinesCreditorAccountsSearchParams,
  ): Observable<IOpalFinesMinorCreditorAccountsResponse> {
    return this.http.post<IOpalFinesMinorCreditorAccountsResponse>(
      `${OPAL_FINES_PATHS.searchMinorCreditorAccounts}`,
      searchParams,
    );
  }

  /**
   * Updates a defendant account with new account notes and comments.
   * Currently returns a mock response since the API is not yet developed.
   *
   * @param accountId - The unique identifier of the defendant account to update.
   * @param payload - The payload containing the updated account notes and version for concurrency control.
   * @returns An Observable that emits the updated defendant account response.
   */
  public patchDefendantAccount(
    accountId: number,
    payload: IOpalFinesUpdateDefendantAccountPayload,
    version?: string,
    businessUnitId?: string,
  ): Observable<IOpalFinesUpdateDefendantAccountResponse> {
    const url = `${OPAL_FINES_PATHS.defendantAccounts}/${accountId}`;
    const headers: Record<string, string> = {};
    if (version) {
      headers['If-Match'] = version;
    }
    if (businessUnitId !== undefined) {
      headers['Business-Unit-Id'] = businessUnitId;
    }

    return this.http.patch<IOpalFinesUpdateDefendantAccountResponse>(url, payload, { headers });
  }

  /**
   * Updates defendant account party details.
   *
   * @param defendantAccountId - The unique identifier of the defendant account.
   * @param defendantAccountPartyId - The unique identifier of the defendant account party.
   * @param payload - The payload containing the updated party details.
   * @param version - The version for optimistic concurrency control (If-Match header).
   * @param businessUnitId - The business unit identifier.
   * @returns An Observable that emits the updated defendant account party response.
   */
  public putDefendantAccountParty(
    defendantAccountId: number,
    defendantAccountPartyId: string,
    payload: IOpalFinesAccountPartyDetails,
    version?: string,
    businessUnitId?: string,
  ): Observable<IOpalFinesAccountDefendantAccountParty> {
    const url = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/${OPAL_FINES_PATHS.defendantAccountParties}/${defendantAccountPartyId}`;

    const headers: Record<string, string> = {};
    if (version) {
      headers['If-Match'] = version;
    }
    if (businessUnitId !== undefined) {
      headers['Business-Unit-Id'] = businessUnitId;
    }

    return this.http.put<IOpalFinesAccountDefendantAccountParty>(url, payload, { headers });
  }

  /**
   * Adds defendant account party details.
   *
   * @param defendantAccountId - The unique identifier of the defendant account.
   * @param payload - The payload containing the new party details.
   * @param version - The version for optimistic concurrency control (If-Match header).
   * @param businessUnitId - The business unit identifier.
   * @returns An Observable that emits the added defendant account party response.
   */
  public postDefendantAccountParty(
    defendantAccountId: number,
    payload: IOpalFinesAccountDefendantAccountPartyPayload,
    version?: string,
    businessUnitId?: string,
  ): Observable<IOpalFinesAccountDefendantAccountParty> {
    const url = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/${OPAL_FINES_PATHS.defendantAccountParties}`;

    const headers: Record<string, string> = {};
    if (version) {
      headers['If-Match'] = version;
    }
    if (businessUnitId !== undefined) {
      headers['Business-Unit-Id'] = businessUnitId;
    }

    return this.http.post<IOpalFinesAccountDefendantAccountParty>(url, payload, { headers });
  }

  /**
   * Deletes defendant account party details.
   *
   * @param defendantAccountId - The unique identifier of the defendant account.
   * @param defendantAccountPartyId - The unique identifier of the defendant account party.
   * @param payload - The payload identifying the party being removed.
   * @param version - The version for optimistic concurrency control (If-Match header).
   * @param businessUnitId - The business unit identifier.
   * @returns An Observable that completes when the party has been deleted.
   */
  public deleteDefendantAccountParty(
    defendantAccountId: number,
    defendantAccountPartyId: string,
    payload: IOpalFinesDeleteDefendantAccountPartyPayload,
    version?: string,
    businessUnitId?: string,
  ): Observable<void> {
    const url = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/${OPAL_FINES_PATHS.defendantAccountParties}/${defendantAccountPartyId}`;

    const headers: Record<string, string> = {};
    if (version) {
      headers['If-Match'] = version;
    }
    if (businessUnitId !== undefined) {
      headers['Business-Unit-Id'] = businessUnitId;
    }

    return this.http.delete<void>(url, { headers, body: payload });
  }

  /** Removes an APR using the current defendant-account version for optimistic locking. */
  public deleteApr(
    accountId: number,
    alternatePaymentReferenceId: number,
    version: string,
  ): Observable<IOpalFinesAprResponse> {
    return this.http
      .delete<IOpalFinesApr>(
        `${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/alternate-payment-references/${alternatePaymentReferenceId}`,
        { ...this.buildIfMatchHeader(version), observe: 'response' },
      )
      .pipe(
        map((response) => ({
          reference: response.body!,
          version: this.extractEtagVersion(response.headers),
        })),
      );
  }

  /**
   * Retrieves the minor creditor account header data for a specific account ID.
   * This method makes an HTTP GET request to fetch the header summary for the specified minor creditor account.
   *
   * @param accountId - The unique identifier of the minor creditor account.
   * @returns An Observable that emits the minor creditor account header data.
   */
  public getMinorCreditorAccountHeadingData(
    accountId: number,
  ): Observable<IOpalFinesAccountMinorCreditorDetailsHeader> {
    const url = `${OPAL_FINES_PATHS.minorCreditorAccounts}/${accountId}/header-summary`;
    return this.http
      .get<IOpalFinesAccountMinorCreditorDetailsHeader>(
        url,
        this.withRetrySafeReadOptions({ observe: 'response' as const }),
      )
      .pipe(
        map((response: HttpResponse<IOpalFinesAccountMinorCreditorDetailsHeader>) => {
          const payload = response.body as IOpalFinesAccountMinorCreditorDetailsHeader;
          const version = this.extractEtagVersion(response.headers);
          return {
            ...payload,
            version,
          };
        }),
      );
  }

  /**
   * Sends a request to add a payment card request for a defendant account.
   *
   * @param defendantAccountId - The unique identifier of the defendant account.
   * @param version - The version string for optimistic concurrency control (If-Match header).
   * @param businessUnitId - The business unit identifier.
   * @param businessUnitUserId - The business unit user identifier.
   * @returns An Observable that emits the response of the payment card request addition.
   */
  public addDefendantAccountPaymentCardRequest(
    defendantAccountId: number,
    version: string,
    businessUnitId: string,
    businessUnitUserId: string,
  ): Observable<IOpalFinesAccountRequestPaymentCardResponse> {
    const url = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/payment-card-request`;
    const headers: Record<string, string> = {};
    if (version) {
      headers['If-Match'] = version;
    }
    if (businessUnitId !== undefined) {
      headers['Business-Unit-Id'] = businessUnitId;
    }
    if (businessUnitUserId !== undefined) {
      headers['Business-Unit-User-Id'] = businessUnitUserId;
    }
    return this.http.post<IOpalFinesAccountRequestPaymentCardResponse>(url, {}, { headers });
  }

  /**
   * Adds an enforcement action to a defendant account.
   *
   * @param defendantAccountId - The unique identifier of the defendant account.
   * @param payload - The enforcement action result responses and optional payment terms.
   * @param version - Optional account version for optimistic concurrency control.
   * @param businessUnitId - Optional business unit identifier.
   * @returns An Observable that emits the submitted payload response.
   */
  public addEnforcementAction(
    defendantAccountId: number,
    payload: IOpalFinesAddEnforcementActionPayload,
    version?: string,
    businessUnitId?: string,
  ): Observable<IOpalFinesAddEnforcementActionPayload> {
    const url = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/enforcements`;
    const headers: Record<string, string> = {};

    if (version) {
      headers['If-Match'] = version;
    }
    if (businessUnitId !== undefined) {
      headers['Business-Unit-Id'] = businessUnitId;
    }

    return this.http.post<IOpalFinesAddEnforcementActionPayload>(url, payload, { headers });
  }

  /**
   * Removes an enforcement hold from a defendant account.
   *
   * @param defendantAccountId - The unique identifier of the defendant account.
   * @param payload - Optional reason stored as an account note.
   * @param businessUnitId - Required business unit identifier.
   * @param version - Optional account version for optimistic concurrency control.
   * @returns An Observable that completes when the hold has been removed.
   */
  public removeEnforcementHold(
    defendantAccountId: number,
    payload: IOpalFinesRemoveEnforcementHoldPayload,
    businessUnitId: string,
    version?: string,
  ): Observable<void> {
    const url = `${OPAL_FINES_PATHS.defendantAccounts}/${defendantAccountId}/remove-enf-hold`;
    const headers: Record<string, string> = {};

    if (version) {
      headers['If-Match'] = version;
    }
    if (businessUnitId !== undefined) {
      headers['Business-Unit-Id'] = businessUnitId;
    }

    return this.http.patch<void>(url, payload, { headers });
  }

  /**
   * Retrieves the minor creditor account details at a glance for a specific tab.
   * If the account details for the specified tab are not already cached, it makes an HTTP request to fetch the data and caches it for future use.
   *
   * @param account_id - The ID of the minor creditor account.
   * @returns An Observable that emits the account details for the at a glance tab.
   */
  public getMinorCreditorAccountAtAGlance(
    account_id: number | null,
  ): Observable<IOpalFinesAccountMinorCreditorAtAGlance> {
    if (!this.cache.minorCreditorAccountAtAGlanceCache$) {
      const url = `${OPAL_FINES_PATHS.minorCreditorAccounts}/${account_id}/at-a-glance`;
      this.cache.minorCreditorAccountAtAGlanceCache$ = this.http
        .get<IOpalFinesAccountMinorCreditorAtAGlance>(
          url,
          this.withRetrySafeReadOptions({ observe: 'response' as const }),
        )
        .pipe(
          map((response: HttpResponse<IOpalFinesAccountMinorCreditorAtAGlance>) => {
            const version = this.extractEtagVersion(response.headers);
            const payload = response.body as IOpalFinesAccountMinorCreditorAtAGlance;
            return {
              ...payload,
              version,
            };
          }),
          shareReplay(1),
        );
    }
    return this.cache.minorCreditorAccountAtAGlanceCache$;
  }

  /**
   * Updates/Patches new data to a minor creditor account.
   *
   * @param accountId - The unique identifier of the minor creditor account to update.
   * @param payload - The payload containing the updated account information.
   * @returns An Observable that emits the updated minor creditor account.
   */
  public updateMinorCreditorAccount(
    accountId: number,
    payload: IOpalFinesUpdateMinorCreditorAccountPayload,
    version: string,
    businessUnitId?: string,
  ): Observable<IOpalFinesUpdateMinorCreditorAccountPayload> {
    const url = `${OPAL_FINES_PATHS.minorCreditorAccounts}/${accountId}`;
    const headers: Record<string, string> = {};
    if (version) {
      headers['If-Match'] = version;
    }
    if (businessUnitId !== undefined) {
      headers['Business-Unit-Id'] = businessUnitId;
    }

    return this.http.patch<IOpalFinesUpdateMinorCreditorAccountPayload>(url, payload, { headers });
  }

  /**
   * Retrieves the minor creditor account details. Used for the creditor tab.
   * If the account details for the specified tab are not already cached, it makes an HTTP request to fetch the data and caches it for future use.
   *
   * @param account_id - The ID of the minor creditor account.
   * @returns An Observable that emits the account details for the creditor tab.
   */
  public getMinorCreditorAccount(account_id: number | null): Observable<IOpalFinesAccountMinorCreditorCreditor> {
    if (!this.cache.minorCreditorAccountCreditorCache$) {
      const url = `${OPAL_FINES_PATHS.minorCreditorAccounts}/${account_id}`;
      this.cache.minorCreditorAccountCreditorCache$ = this.http
        .get<IOpalFinesAccountMinorCreditorCreditor>(
          url,
          this.withRetrySafeReadOptions({ observe: 'response' as const }),
        )
        .pipe(
          map((response: HttpResponse<IOpalFinesAccountMinorCreditorCreditor>) => {
            const version = this.extractEtagVersion(response.headers);
            const payload = response.body as IOpalFinesAccountMinorCreditorCreditor;
            return {
              ...payload,
              version,
            };
          }),
          shareReplay(1),
        );
    }
    return this.cache.minorCreditorAccountCreditorCache$;
  }

  /**
   * Retrieves the central fund details for a specific business unit.
   *
   * @param busunessUnitId - The ID of the business unit.
   * @returns An Observable that emits the central fund details.
   */
  public getCentralFund(busunessUnitId: number): Observable<IOpalFinesCentralFund> {
    const url = `${OPAL_FINES_PATHS.centralFunds}/${busunessUnitId}`;
    return this.http.get<IOpalFinesCentralFund>(url);
  }

  /**
   * Retrieves the minor creditor account details history and notes tab data.
   * Unfiltered history uses the tab cache. Filtered history always makes a new request with the submitted query params.
   *
   * @param account_id - The ID of the minor creditor account.
   * @param filterParams - Optional query parameters for filtering account history.
   * @returns An Observable that emits the account history data.
   */
  public getMinorCreditorAccountHistoryAndNotesTabData(
    account_id: number | null,
    filterParams?: IOpalFinesMinorCreditorAccountHistoryParams,
  ): Observable<IOpalFinesAccountMinorCreditorDetailsHistoryAndNotesTabRefData> {
    const url = `${OPAL_FINES_PATHS.minorCreditorAccounts}/${account_id}/history`;
    const options = this.buildHistoryReadOptions(
      filterParams
        ? (Object.fromEntries(Object.entries(filterParams).filter(([, value]) => value !== undefined)) as Record<
            string,
            string
          >)
        : undefined,
    );

    const request$ = this.http.get<IOpalFinesAccountMinorCreditorDetailsHistoryAndNotesTabRefData>(url, options).pipe(
      map((response: HttpResponse<IOpalFinesAccountMinorCreditorDetailsHistoryAndNotesTabRefData>) => {
        const version = this.extractEtagVersion(response.headers);
        const payload = response.body as IOpalFinesAccountMinorCreditorDetailsHistoryAndNotesTabRefData;
        return {
          ...payload,
          version,
        };
      }),
      shareReplay(1),
    );

    if (filterParams) {
      return request$;
    }

    this.cache.minorCreditorAccountHistoryAndNotesCache$ ??= request$;
    return this.cache.minorCreditorAccountHistoryAndNotesCache$;
  }

  /**
   * Retrieves the major creditor account header data for a specific account ID.
   * This method makes an HTTP GET request to fetch the header summary for the specified major creditor account.
   *
   * @param accountId - The unique identifier of the major creditor account.
   * @returns An Observable that emits the major creditor account header data.
   */
  public getMajorCreditorAccountHeadingData(
    accountId: number,
  ): Observable<IOpalFinesAccountMajorCreditorDetailsHeader> {
    const url = `${OPAL_FINES_PATHS.majorCreditorAccounts}/${accountId}/header-summary`;
    return this.http
      .get<IOpalFinesAccountMajorCreditorDetailsHeader>(
        url,
        this.withRetrySafeReadOptions({ observe: 'response' as const }),
      )
      .pipe(
        map((response: HttpResponse<IOpalFinesAccountMajorCreditorDetailsHeader>) => {
          const payload = response.body as IOpalFinesAccountMajorCreditorDetailsHeader;
          const version = this.extractEtagVersion(response.headers);
          return {
            ...payload,
            version,
          };
        }),
      );
  }

  /**
   * Retrieves the major creditor account details at a glance for a specific tab.
   * If the account details for the specified tab are not already cached, it makes an HTTP request to fetch the data and caches it for future use.
   *
   * @param account_id - The ID of the major creditor account.
   * @returns An Observable that emits the account details for the at a glance tab.
   */
  public getMajorCreditorAccountAtAGlance(
    account_id: number | null,
  ): Observable<IOpalFinesAccountMajorCreditorAtAGlance> {
    if (!this.cache.majorCreditorAccountAtAGlanceCache$) {
      const url = `${OPAL_FINES_PATHS.majorCreditorAccounts}/${account_id}/at-a-glance`;
      this.cache.majorCreditorAccountAtAGlanceCache$ = this.http
        .get<IOpalFinesAccountMajorCreditorAtAGlance>(
          url,
          this.withRetrySafeReadOptions({ observe: 'response' as const }),
        )
        .pipe(
          map((response: HttpResponse<IOpalFinesAccountMajorCreditorAtAGlance>) => {
            const version = this.extractEtagVersion(response.headers);
            const payload = response.body as IOpalFinesAccountMajorCreditorAtAGlance;
            return {
              ...payload,
              version,
            };
          }),
          shareReplay(1),
        );
    }
    return this.cache.majorCreditorAccountAtAGlanceCache$;
  }

  /**
   * Retrieves the defendant account consolidated accounts data.
   * If the account details for the specified tab are not already cached, it makes an HTTP request to fetch the data and caches it for future use.
   *
   * @param account_id - The ID of the defendant account.
   * @returns An Observable that emits the account details for the consolidated accounts tab.
   */
  public getDefendantAccountConsolidatedAccounts(
    account_id: number | null,
  ): Observable<IOpalFinesAccountDefendantDetailsConsolidatedAccounts> {
    if (!this.cache.defendantAccountConsolidatedAccountsCache$) {
      const url = `${OPAL_FINES_PATHS.defendantAccounts}/${account_id}/consolidated-accounts`;
      this.cache.defendantAccountConsolidatedAccountsCache$ = this.http
        .get<IOpalFinesAccountDefendantDetailsConsolidatedAccount[]>(url, { observe: 'response' })
        .pipe(
          map((response: HttpResponse<IOpalFinesAccountDefendantDetailsConsolidatedAccount[]>) => {
            const version = this.extractEtagVersion(response.headers);
            return {
              consolidated_accounts: response.body ?? [],
              version,
            };
          }),
          shareReplay(1),
        );
    }
    return this.cache.defendantAccountConsolidatedAccountsCache$;
  }

  /**
   * Retrieves the major creditor account history and notes tab data.
   * Unfiltered history uses the tab cache. Filtered history always makes a new request with the submitted query params.
   *
   * @param account_id - The ID of the major creditor account.
   * @param filterParams - Optional query parameters for filtering account history.
   * @returns An Observable that emits the account history data.
   */
  public getMajorCreditorAccountHistoryAndNotesTabData(
    account_id: number | null,
    filterParams?: IOpalFinesMajorCreditorAccountHistoryParams,
  ): Observable<IOpalFinesAccountMajorCreditorDetailsHistoryAndNotesTabRefData> {
    const url = `${OPAL_FINES_PATHS.majorCreditorAccounts}/${account_id}/history`;
    const options = this.buildHistoryReadOptions(
      filterParams
        ? (Object.fromEntries(Object.entries(filterParams).filter(([, value]) => value !== undefined)) as Record<
            string,
            string
          >)
        : undefined,
    );

    const request$ = this.http.get<IOpalFinesAccountMajorCreditorDetailsHistoryAndNotesTabRefData>(url, options).pipe(
      map((response: HttpResponse<IOpalFinesAccountMajorCreditorDetailsHistoryAndNotesTabRefData>) => {
        const version = this.extractEtagVersion(response.headers);
        const payload = response.body as IOpalFinesAccountMajorCreditorDetailsHistoryAndNotesTabRefData;
        return {
          ...payload,
          version,
        };
      }),
      shareReplay(1),
    );

    if (filterParams) {
      return request$;
    }

    this.cache.majorCreditorAccountHistoryAndNotesCache$ ??= request$;
    return this.cache.majorCreditorAccountHistoryAndNotesCache$;
  }

  /**
   * Retrieves matching tills without caching operational allocation state.
   * Array filters use the endpoint's comma-separated query convention.
   */
  public getTills(params: IOpalFinesTillsParams): Observable<IOpalFinesTillsResponse> {
    let httpParams = new HttpParams();

    if (params.statuses?.length) {
      httpParams = httpParams.set(this.PARAM_STATUSES, params.statuses.join(','));
    }
    if (params.auto_payments !== undefined) {
      httpParams = httpParams.set(this.PARAM_AUTO_PAYMENTS, params.auto_payments);
    }
    if (params.business_unit_ids?.length) {
      httpParams = httpParams.set(this.PARAM_BUSINESS_UNIT_IDS, params.business_unit_ids.join(','));
    }

    return this.http.get<IOpalFinesTillsResponse>(
      OPAL_FINES_PATHS.tills,
      this.withRetrySafeReadOptions({ params: httpParams }),
    );
  }

  /** Submits a batch for asynchronous allocation without automatically retrying the mutation. */
  public allocateTills(payload: IOpalFinesAllocateTillsRequest): Observable<void> {
    return this.http.post<void>(OPAL_FINES_PATHS.allocateTills, payload);
  }
}
