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
} from '@hmcts/opal-frontend-common/services/history-transformation-service';
import { IOpalFinesSourceMapping } from '@services/fines/opal-fines-service/interfaces/opal-fines-source-mapping.interface';
import { OPAL_FINES_CREDITOR_ACCOUNT_TYPES } from '@services/fines/opal-fines-service/constants/opal-fines-creditor-account-types.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_API_VALUES as API_VALUES } from '../constants/fines-suspense-item-history-api-values.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_LABELS as LABELS } from '../constants/fines-suspense-item-history-labels.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_DETAILS_CONFIG } from '../constants/fines-suspense-item-history-details-config.constant';

/**
 * Configures the shared transformer to render suspense transactions and notes.
 * The history mapper adds the `type` field used to select the appropriate transformer.
 *
 * @param sources - Payment-source codes and display names for the current transformation.
 * @returns Configuration containing the suspense formatters and descriptive fallback fields.
 */
export const createSuspenseHistoryTransformationConfig = (
  sources: IOpalFinesSourceMapping[],
): IHistoryTransformationConfig => {
  return {
    ...FINES_SUSPENSE_ITEM_HISTORY_DETAILS_CONFIG,
    transformers: {
      [API_VALUES.historyItemTypes.transaction]: (item) => transformTransactionDetails(item, sources),
      [API_VALUES.historyItemTypes.note]: (item) =>
        createHistoryDetails([createHistoryTextPart(readDisplayText(item, 'note.note_text'))]),
    },
  };
};

/**
 * Reads a nested display value using a dot-separated property path.
 * Preserves nonblank strings and converts numbers, including zero, to text; missing,
 * blank and structured values return null. Surrounding whitespace is retained.
 *
 * @param item - Raw history item or details object to read.
 * @param path - Dot-separated path relative to the supplied object.
 * @returns Displayable string or number text, or null when no display value exists.
 */
const readDisplayText = (item: THistoryDetailsRawItem, path: string): string | null => {
  return getHistoryMappingString(item, [path]);
};

/**
 * Creates a plain label followed by its value, omitting the whole part when the value is absent.
 * Labels are deliberately unbolded to preserve the suspense details presentation.
 *
 * @param label - Display label without its trailing colon.
 * @param value - Display text, or null when the value is absent.
 * @returns A structured label/value part, or null for an absent value.
 */
const labelValuePart = (label: string, value: string | null): IHistoryDetailsPart | null => {
  return value === null
    ? null
    : createHistoryDetailsPart([createHistoryFragment(`${label}:`), createHistoryFragment(value)]);
};

/**
 * Resolves a payment-source label, retaining an unmapped code so the source remains visible.
 *
 * @param code - Payment-source code, or null when no source was supplied.
 * @param sources - Available code-to-display-name mappings.
 * @returns Mapped display name, the original unmapped code, or null for an absent source.
 */
const sourceName = (code: string | null, sources: IOpalFinesSourceMapping[]): string | null => {
  return sources.find((source) => source.code === code)?.display_name ?? code;
};

/**
 * Builds manual-payment details in payment, payer and additional-information order.
 * Includes the source for credit transfers and a reference for the configured payment methods.
 *
 * @param details - Manual-payment details containing payment and optional payer information.
 * @param sources - Payment-source mappings used for credit-transfer descriptions.
 * @returns Structured payment details with absent values omitted.
 */
const formatManualPayment = (details: THistoryDetailsRawItem, sources: IOpalFinesSourceMapping[]): IHistoryDetails => {
  const receivedFrom = readDisplayText(details, 'payment_details.received_from');
  const method = readDisplayText(details, 'payment_details.payment_method');
  const parts = [
    createHistoryTextPart(LABELS.manualPayment),
    labelValuePart(LABELS.fields.courtFeeCode, readDisplayText(details, 'court_fee_code')),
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
        sourceName(readDisplayText(details, 'payment_details.payment_source.payment_source'), sources),
      ),
    );
  }
  if (method !== null && API_VALUES.methods.withReference.includes(method)) {
    parts.push(labelValuePart(LABELS.fields.reference, readDisplayText(details, 'payment_details.payment_reference')));
  }
  const payerType = readDisplayText(details, 'payer_details.payer_type');
  parts.push(
    labelValuePart(LABELS.fields.payer, payerType === API_VALUES.payer.organisation ? LABELS.company : payerType),
    createHistoryTextPart(readDisplayText(details, 'payer_details.payer_name')),
    createHistoryTextPart(readDisplayText(details, 'payer_details.payer_address')),
    createHistoryTextPart(readDisplayText(details, 'relevant_details')),
  );
  return createHistoryDetails(parts);
};

/**
 * Builds automatic-payment details using the originator reference, or the defendant
 * account number when no displayable originator reference is present.
 *
 * @param details - Automatic-payment details containing an account reference and source code.
 * @param sources - Payment-source mappings used to display the source name.
 * @returns Structured automatic-payment details with absent values omitted.
 */
const formatAutomaticPayment = (
  details: THistoryDetailsRawItem,
  sources: IOpalFinesSourceMapping[],
): IHistoryDetails => {
  return createHistoryDetails([
    createHistoryTextPart(LABELS.autoPayment),
    labelValuePart(
      LABELS.fields.accountNumber,
      getHistoryMappingString(details, ['originator_reference', 'defendant_account_number']),
    ),
    labelValuePart(LABELS.fields.source, sourceName(readDisplayText(details, 'payment_source'), sources)),
  ]);
};

/**
 * Builds the account and name parts shared by defendant transfers, repayments and adjustments.
 * Selects the organisation name or joins the available individual-name fields.
 *
 * @param details - Details containing the defendant account number and party name.
 * @returns Defendant account and name parts in display order, with nulls for absent parts.
 */
const defendantParts = (details: THistoryDetailsRawItem): Array<IHistoryDetailsPart | null> => {
  const organisation = getHistoryValueByPath(details, 'defendant_name.organisation_flag');
  const name =
    organisation === true
      ? readDisplayText(details, 'defendant_name.organisation_details.organisation_name')
      : ['title', 'forenames', 'surname']
          .map((field) => readDisplayText(details, `defendant_name.individual_details.${field}`))
          .filter((part) => part !== null)
          .join(' ');
  return [
    labelValuePart(LABELS.fields.defendant, readDisplayText(details, 'defendant_account_number')),
    createHistoryTextPart(name),
  ];
};

/**
 * Builds the creditor type, name and address shared by repayments and creditor transactions.
 * A true/false organisation flag selects a minor-creditor company/individual; otherwise
 * only the available major-creditor name is used, without a minor-creditor type label.
 *
 * @param details - Details containing the creditor summary and address.
 * @returns Creditor type, name and address parts in display order, with nulls for absent parts.
 */
const creditorParts = (details: THistoryDetailsRawItem): Array<IHistoryDetailsPart | null> => {
  const organisation = getHistoryValueByPath(details, 'creditor_summary.minor_creditor_organisation_flag');
  let type: string | null = null;
  let name = readDisplayText(details, 'creditor_summary.major_creditor_name');
  if (organisation === true) {
    type = LABELS.company;
    name = readDisplayText(details, 'creditor_summary.company_name.organisation_name');
  } else if (organisation === false) {
    type = LABELS.individual;
    name = ['forenames', 'surname']
      .map((field) => readDisplayText(details, `creditor_summary.individual_name.${field}`))
      .filter((part) => part !== null)
      .join(' ');
  }
  // The shared reader has already converted missing and blank lines to null.
  const address = ['address_line_1', 'address_line_2', 'address_line_3', 'address_line_4', 'address_line_5', 'postcode']
    .map((field) => readDisplayText(details, `creditor_address.${field}`))
    .filter((line) => line !== null)
    .join(', ');
  return [
    labelValuePart(LABELS.fields.creditorType, type),
    createHistoryTextPart(name),
    createHistoryTextPart(address),
  ];
};

/**
 * Builds a creditor repayment description with the payment method and minor-creditor account.
 * Uses the suspense cheque wording while retaining other returned method descriptions.
 *
 * @param details - Creditor repayment details, including the payment method and account number.
 * @returns Structured creditor repayment details with absent values omitted.
 */
const formatRepayment = (details: THistoryDetailsRawItem): IHistoryDetails => {
  const method = readDisplayText(details, 'creditor_payment_method');
  return createHistoryDetails([
    ...creditorParts(details),
    createHistoryTextPart(method === API_VALUES.paymentMethod.cheque ? LABELS.cheque : method),
    labelValuePart(LABELS.fields.minorCreditor, readDisplayText(details, 'creditor_account_number')),
  ]);
};

/**
 * Builds creditor details with an account label selected from the creditor account type.
 * Uses the minor-creditor label for minor accounts and the generic label for other types.
 *
 * @param details - Creditor details containing the summary, address and account number.
 * @returns Structured creditor details followed by the labelled account number.
 */
const formatCreditor = (details: THistoryDetailsRawItem): IHistoryDetails => {
  const accountLabel =
    readDisplayText(details, 'creditor_summary.creditor_account_type_reference.creditor_account_type') ===
    OPAL_FINES_CREDITOR_ACCOUNT_TYPES.minor
      ? LABELS.fields.minorCreditor
      : LABELS.fields.accountNumber;
  return createHistoryDetails([
    ...creditorParts(details),
    labelValuePart(accountLabel, readDisplayText(details, 'creditor_account_number')),
  ]);
};

/**
 * Selects the suspense layout while preserving empty-details and fallback behaviour.
 * A transaction code can use several layouts, so recognised events are formatted from
 * the properties present in their returned details.
 *
 * @param item - Raw transaction containing its type and details payload.
 * @param sources - Payment-source mappings used by payment layouts.
 * @returns Formatted details, descriptive fallback text, or empty details for excluded/absent data.
 */
const transformTransactionDetails = (
  item: THistoryDetailsRawItem,
  sources: IOpalFinesSourceMapping[],
): IHistoryDetails => {
  const code = readDisplayText(item, 'transaction_type.transaction_type_code');
  // Transfers to HMCTS/Other intentionally have no Details description.
  if (code === API_VALUES.types.transferOther) return createHistoryDetails([]);
  // Unknown events may still supply useful descriptive text, even when Details are absent.
  if (code === null || !API_VALUES.transactionTypes.includes(code)) {
    return fallbackDetails(item);
  }
  const details = item['details'];
  // Known events with absent Details stay empty instead of falling back to the event name.
  if (details === null || details === undefined) return createHistoryDetails([]);
  if (!isHistoryRecord(details)) return fallbackDetails(item);
  return transformTransactionLayout(details, sources) ?? fallbackDetails(item);
};

/**
 * Selects the first matching details layout from its distinguishing properties.
 * Checks property presence so nullable values still identify their layout.
 *
 * @param details - Details object already checked by the transaction transformer.
 * @param sources - Payment-source mappings used by payment layouts.
 * @returns Structured details, or null when no recognised layout matches.
 */
const transformTransactionLayout = (
  details: THistoryDetailsRawItem,
  sources: IOpalFinesSourceMapping[],
): IHistoryDetails | null => {
  if ('payment_details' in details) return formatManualPayment(details, sources);
  if ('payment_source' in details) return formatAutomaticPayment(details, sources);
  // Adjustments also contain defendant details, so select their fuller layout first.
  if ('imposition_id' in details) {
    return createHistoryDetails([
      ...defendantParts(details),
      labelValuePart(LABELS.fields.imposition, readDisplayText(details, 'imposition_id')),
      ...creditorParts(details),
    ]);
  }
  if ('defendant_name' in details) return createHistoryDetails(defendantParts(details));
  // Repayments also contain a creditor account number; keep their payment method visible.
  if ('creditor_payment_method' in details) return formatRepayment(details);
  if ('creditor_account_number' in details) return formatCreditor(details);
  if ('reversal_description' in details) {
    return createHistoryDetails([createHistoryTextPart(readDisplayText(details, 'reversal_description'))]);
  }
  return null;
};

/**
 * Uses the first displayable descriptive field, then the transaction display name.
 * The shared reader skips blank and structured values so they cannot hide a later fallback.
 *
 * @param item - Raw transaction whose code or details layout could not be formatted.
 * @returns Structured details containing the fallback text, or empty details when none is available.
 */
const fallbackDetails = (item: THistoryDetailsRawItem): IHistoryDetails => {
  return createHistoryDetails([
    createHistoryTextPart(getHistoryMappingString(item, FINES_SUSPENSE_ITEM_HISTORY_DETAILS_CONFIG.fallbackAliases)),
  ]);
};
