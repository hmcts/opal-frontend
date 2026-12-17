import {
  createHistoryDetails,
  createHistoryDetailsPart,
  createHistoryFragment,
  createHistoryTextPart,
  getHistoryMappingString,
  getHistoryValueByPath,
  IHistoryDetails,
  IHistoryDetailsPart,
  IHistoryTransformationConfig,
  isHistoryRecord,
  THistoryDetailsRawItem,
  transformHistoryFallbackDetails,
} from '@hmcts/opal-frontend-common/services/history-transformation-service';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { IOpalFinesSourceMapping } from '@services/fines/opal-fines-service/interfaces/opal-fines-source-mapping.interface';
import { OPAL_FINES_CREDITOR_ACCOUNT_TYPES } from '@services/fines/opal-fines-service/constants/opal-fines-creditor-account-types.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_API_VALUES as API_VALUES } from '../constants/fines-suspense-item-history-api-values.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_LABELS as LABELS } from '../constants/fines-suspense-item-history-labels.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_DETAILS_CONFIG } from '../constants/fines-suspense-item-history-details-config.constant';

/** Configures the shared transformer with suspense layouts and the current payment-source reference data. */
export function createSuspenseHistoryTransformationConfig(
  sources: IOpalFinesSourceMapping[],
  utilsService: UtilsService,
): IHistoryTransformationConfig {
  return {
    ...FINES_SUSPENSE_ITEM_HISTORY_DETAILS_CONFIG,
    historyItemTypeAliases: ['type'],
    transformers: {
      [API_VALUES.historyItemTypes.transaction]: (item) => transformTransactionDetails(item, sources, utilsService),
      [API_VALUES.historyItemTypes.note]: (item) => createHistoryDetails([textPart(read(item, 'note.note_text'))]),
    },
  };
}

function read(item: THistoryDetailsRawItem, path: string): string | null {
  return getHistoryMappingString(item, [path]);
}

function textPart(value: string | null): IHistoryDetailsPart | null {
  return createHistoryTextPart(value?.trim() ? value : null);
}

/** Keep labels plain, matching the existing suspense display. */
function labelValuePart(label: string, value: string | null): IHistoryDetailsPart | null {
  return value === null
    ? null
    : createHistoryDetailsPart([createHistoryFragment(`${label}:`), createHistoryFragment(value)]);
}

function sourceName(code: string | null, sources: IOpalFinesSourceMapping[]): string | null {
  return sources.find((source) => source.code === code)?.display_name ?? code;
}

function formatManualPayment(details: THistoryDetailsRawItem, sources: IOpalFinesSourceMapping[]): IHistoryDetails {
  const receivedFrom = read(details, 'payment_details.received_from');
  const method = read(details, 'payment_details.payment_method');
  const parts = [
    textPart(LABELS.manualPayment),
    labelValuePart(LABELS.fields.courtFeeCode, read(details, 'court_fee_code')),
    labelValuePart(
      LABELS.fields.receivedFrom,
      receivedFrom === API_VALUES.receivedFrom.thirdParty ? LABELS.thirdParty : receivedFrom,
    ),
    labelValuePart(LABELS.fields.method, method),
  ];
  if (method === API_VALUES.methods.creditTransfer) {
    parts.push(
      labelValuePart(
        LABELS.fields.source,
        sourceName(read(details, 'payment_details.payment_source.payment_source'), sources),
      ),
    );
  }
  if (method !== null && API_VALUES.methods.withReference.includes(method)) {
    parts.push(labelValuePart(LABELS.fields.reference, read(details, 'payment_details.payment_reference')));
  }
  const payerType = read(details, 'payer_details.payer_type');
  parts.push(
    labelValuePart(LABELS.fields.payer, payerType === API_VALUES.payer.organisation ? LABELS.company : payerType),
    textPart(read(details, 'payer_details.payer_name')),
    textPart(read(details, 'payer_details.payer_address')),
    textPart(read(details, 'relevant_details')),
  );
  return createHistoryDetails(parts);
}

function formatAutomaticPayment(details: THistoryDetailsRawItem, sources: IOpalFinesSourceMapping[]): IHistoryDetails {
  return createHistoryDetails([
    textPart(LABELS.autoPayment),
    labelValuePart(
      LABELS.fields.accountNumber,
      getHistoryMappingString(details, ['originator_reference', 'defendant_account_number']),
    ),
    labelValuePart(LABELS.fields.source, sourceName(read(details, 'payment_source'), sources)),
  ]);
}

function defendantParts(details: THistoryDetailsRawItem): Array<IHistoryDetailsPart | null> {
  const organisation = getHistoryValueByPath(details, 'defendant_name.organisation_flag');
  const name =
    organisation === true
      ? read(details, 'defendant_name.organisation_details.organisation_name')
      : ['title', 'forenames', 'surname']
          .map((field) => read(details, `defendant_name.individual_details.${field}`))
          .filter((part) => part !== null)
          .join(' ');
  return [labelValuePart(LABELS.fields.defendant, read(details, 'defendant_account_number')), textPart(name)];
}

function creditorParts(details: THistoryDetailsRawItem, utilsService: UtilsService): Array<IHistoryDetailsPart | null> {
  const organisation = getHistoryValueByPath(details, 'creditor_summary.minor_creditor_organisation_flag');
  let type: string | null = null;
  let name = read(details, 'creditor_summary.major_creditor_name');
  if (organisation === true) {
    type = LABELS.company;
    name = read(details, 'creditor_summary.company_name.organisation_name');
  } else if (organisation === false) {
    type = LABELS.individual;
    name = ['forenames', 'surname']
      .map((field) => read(details, `creditor_summary.individual_name.${field}`))
      .filter((part) => part !== null)
      .join(' ');
  }
  const address = utilsService
    .formatAddress(
      ['address_line_1', 'address_line_2', 'address_line_3', 'address_line_4', 'address_line_5', 'postcode'].map(
        (field) => read(details, `creditor_address.${field}`),
      ),
    )
    .join(', ');
  return [labelValuePart(LABELS.fields.creditorType, type), textPart(name), textPart(address)];
}

function formatRepayment(details: THistoryDetailsRawItem, utilsService: UtilsService): IHistoryDetails {
  const method = read(details, 'creditor_payment_method');
  return createHistoryDetails([
    ...creditorParts(details, utilsService),
    textPart(method === API_VALUES.paymentMethod.cheque ? LABELS.cheque : method),
    labelValuePart(LABELS.fields.minorCreditor, read(details, 'creditor_account_number')),
  ]);
}

function formatCreditor(details: THistoryDetailsRawItem, utilsService: UtilsService): IHistoryDetails {
  const accountLabel =
    read(details, 'creditor_summary.creditor_account_type_reference.creditor_account_type') ===
    OPAL_FINES_CREDITOR_ACCOUNT_TYPES.minor
      ? LABELS.fields.minorCreditor
      : LABELS.fields.accountNumber;
  return createHistoryDetails([
    ...creditorParts(details, utilsService),
    labelValuePart(accountLabel, read(details, 'creditor_account_number')),
  ]);
}

/** A code can have several layouts (for example manual and automatic payments), so inspect its returned details. */
function transformTransactionDetails(
  item: THistoryDetailsRawItem,
  sources: IOpalFinesSourceMapping[],
  utilsService: UtilsService,
): IHistoryDetails {
  const code = read(item, 'transaction_type.transaction_type_code');
  if (code === API_VALUES.types.transferOther) return createHistoryDetails([]);
  if (code === null || !API_VALUES.transactionTypes.includes(code)) {
    return fallbackDetails(item);
  }
  const details = item['details'];
  if (details === null || details === undefined) return createHistoryDetails([]);
  if (!isHistoryRecord(details)) return fallbackDetails(item);
  return transformTransactionLayout(details, sources, utilsService) ?? fallbackDetails(item);
}

function transformTransactionLayout(
  details: THistoryDetailsRawItem,
  sources: IOpalFinesSourceMapping[],
  utilsService: UtilsService,
): IHistoryDetails | null {
  if ('payment_details' in details) return formatManualPayment(details, sources);
  if ('payment_source' in details) return formatAutomaticPayment(details, sources);
  if ('imposition_id' in details) {
    return createHistoryDetails([
      ...defendantParts(details),
      labelValuePart(LABELS.fields.imposition, read(details, 'imposition_id')),
      ...creditorParts(details, utilsService),
    ]);
  }
  if ('defendant_name' in details) return createHistoryDetails(defendantParts(details));
  if ('creditor_payment_method' in details) return formatRepayment(details, utilsService);
  if ('creditor_account_number' in details) return formatCreditor(details, utilsService);
  if ('reversal_description' in details) return createHistoryDetails([textPart(read(details, 'reversal_description'))]);
  return null;
}

/** Skip blank or structured values so an unfamiliar payload can still fall back to its display name. */
function fallbackDetails(item: THistoryDetailsRawItem): IHistoryDetails {
  return transformHistoryFallbackDetails(item, {
    ...FINES_SUSPENSE_ITEM_HISTORY_DETAILS_CONFIG,
    fallbackAliases: FINES_SUSPENSE_ITEM_HISTORY_DETAILS_CONFIG.fallbackAliases.filter(
      (path) => read(item, path) !== null,
    ),
  });
}
