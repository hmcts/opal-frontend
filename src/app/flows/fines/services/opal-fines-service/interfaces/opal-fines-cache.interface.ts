import { IOpalFinesSuspenseItemSummary } from './opal-fines-suspense-item-summary.interface';
import { IOpalFinesSourceMapping } from './opal-fines-source-mapping.interface';
import { Observable } from 'rxjs';
import { IOpalFinesAccountDefendantDetailsConsolidatedAccounts } from './opal-fines-account-defendant-account-consolidated-accounts.interface';
import { IOpalFinesCourtRefData } from './opal-fines-court-ref-data.interface';
import { IOpalFinesBusinessUnitRefData } from './opal-fines-business-unit-ref-data.interface';
import { IOpalFinesLocalJusticeAreaRefData } from './opal-fines-local-justice-area-ref-data.interface';
import { IOpalFinesResultsRefData } from './opal-fines-results-ref-data.interface';
import { IOpalFinesOffencesRefData } from './opal-fines-offences-ref-data.interface';
import { IOpalFinesMajorCreditorRefData } from './opal-fines-major-creditor-ref-data.interface';
import { IOpalFinesDraftAccountsResponse } from './opal-fines-draft-account-data.interface';
import { IOpalFinesProsecutorRefData } from './opal-fines-prosecutor-ref-data.interface';
import { IOpalFinesAccountDefendantAtAGlance } from './opal-fines-account-defendant-at-a-glance.interface';
import { IOpalFinesAccountDefendantAccountParty } from './opal-fines-account-defendant-account-party.interface';
import { IOpalFinesAccountDefendantDetailsEnforcementTabRefData } from './opal-fines-account-defendant-details-enforcement-tab-ref-data.interface';
import { IOpalFinesAccountDefendantDetailsImpositionsTabRefData } from './opal-fines-account-defendant-details-impositions-tab-ref-data.interface';
import { IOpalFinesAccountDefendantDetailsHistoryAndNotesTabRefData } from './opal-fines-account-defendant-details-history-and-notes-tab-ref-data.interface';
import { IOpalFinesAccountDefendantDetailsPaymentTermsLatest } from './opal-fines-account-defendant-details-payment-terms-latest.interface';
import { IOpalFinesAccountDefendantDetailsFixedPenaltyTabRefData } from './opal-fines-account-defendant-details-fixed-penalty-tab-ref-data.interface';
import { IOpalFinesResultRefData } from './opal-fines-result-ref-data.interface';
import { IOpalFinesAccountMinorCreditorAtAGlance } from './opal-fines-account-minor-creditor-at-a-glance.interface';
import { IOpalFinesEnforcersRefData } from './opal-fines-enforcers-ref-data.interface';
import { IOpalFinesAccountMinorCreditorCreditor } from './opal-fines-account-minor-creditor-creditor.interface';
import { IOpalFinesAccountMajorCreditorAtAGlance } from './opal-fines-account-major-creditor-at-a-glance.interface';
import { IOpalFinesAccountMinorCreditorDetailsHistoryAndNotesTabRefData } from './opal-fines-account-minor-creditor-details-history-and-notes-tab-ref-data.interface';
import { IOpalFinesReport } from './opal-fines-report.interface';
import { IOpalFinesAccountMajorCreditorDetailsHistoryAndNotesTabRefData } from './opal-fines-account-major-creditor-details-history-and-notes-tab-ref-data.interface';

export interface IOpalFinesCache {
  suspenseItemSummaryCache$: { [key: string]: Observable<IOpalFinesSuspenseItemSummary> };
  sourceMappingsCache$: Observable<IOpalFinesSourceMapping[]> | null;
  courtRefDataCache$: { [key: string]: Observable<IOpalFinesCourtRefData> };
  businessUnitsCache$: Observable<IOpalFinesBusinessUnitRefData> | null;
  businessUnitsPermissionCache$: { [key: string]: Observable<IOpalFinesBusinessUnitRefData> };
  localJusticeAreasCache$: Observable<IOpalFinesLocalJusticeAreaRefData> | null;
  localJusticeAreasLjaTypeCache$: { [key: string]: Observable<IOpalFinesLocalJusticeAreaRefData> };
  resultsCache$: { [key: string]: Observable<IOpalFinesResultsRefData> };
  resultCache$: Map<
    string,
    Partial<Record<`${'default' | 'welsh'}:${'local' | 'global'}`, Observable<IOpalFinesResultRefData>>>
  >;
  offenceCodesCache$: { [key: string]: Observable<IOpalFinesOffencesRefData> };
  majorCreditorsCache$: { [key: string]: Observable<IOpalFinesMajorCreditorRefData> };
  draftAccountsCache$: { [key: string]: Observable<IOpalFinesDraftAccountsResponse> };
  prosecutorDataCache$: { [key: string]: Observable<IOpalFinesProsecutorRefData> };
  defendantAccountAtAGlanceCache$: Observable<IOpalFinesAccountDefendantAtAGlance> | null;
  defendantAccountPartyCache$: Record<string, Observable<IOpalFinesAccountDefendantAccountParty>>;
  defendantAccountParentOrGuardianAccountPartyCache$: Observable<IOpalFinesAccountDefendantAccountParty> | null;
  defendantAccountEnforcementCache$: Observable<IOpalFinesAccountDefendantDetailsEnforcementTabRefData> | null;
  defendantAccountImpositionsCache$: Observable<IOpalFinesAccountDefendantDetailsImpositionsTabRefData> | null;
  defendantAccountConsolidatedAccountsCache$: Observable<IOpalFinesAccountDefendantDetailsConsolidatedAccounts> | null;
  defendantAccountHistoryAndNotesCache$: Observable<IOpalFinesAccountDefendantDetailsHistoryAndNotesTabRefData> | null;
  defendantAccountPaymentTermsLatestCache$: Observable<IOpalFinesAccountDefendantDetailsPaymentTermsLatest> | null;
  defendantAccountFixedPenaltyCache$: Observable<IOpalFinesAccountDefendantDetailsFixedPenaltyTabRefData> | null;
  minorCreditorAccountAtAGlanceCache$: Observable<IOpalFinesAccountMinorCreditorAtAGlance> | null;
  minorCreditorAccountCreditorCache$: Observable<IOpalFinesAccountMinorCreditorCreditor> | null;
  majorCreditorAccountAtAGlanceCache$: Observable<IOpalFinesAccountMajorCreditorAtAGlance> | null;
  majorCreditorAccountHistoryAndNotesCache$: Observable<IOpalFinesAccountMajorCreditorDetailsHistoryAndNotesTabRefData> | null;
  minorCreditorAccountHistoryAndNotesCache$: Observable<IOpalFinesAccountMinorCreditorDetailsHistoryAndNotesTabRefData> | null;
  enforcersCache$: Observable<IOpalFinesEnforcersRefData> | null;
  reportsCache$: { [key: string]: Observable<IOpalFinesReport> };
}
