import { inject, Injectable } from '@angular/core';
import { IOpalFinesSuspenseAdjustmentDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-adjustment-details.interface';
import { IOpalFinesSuspenseCreditorDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-creditor-details.interface';
import { IOpalFinesSuspenseDefendantDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-defendant-details.interface';
import { IOpalFinesSuspensePayerDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-payer-details.interface';
import { IOpalFinesSuspensePaymentDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-payment-details.interface';
import { IOpalFinesSuspenseRepaymentDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-repayment-details.interface';
import { OpalFinesSuspenseAutomaticPaymentDetails } from '@services/fines/opal-fines-service/types/opal-fines-suspense-automatic-payment-details.type';
import { OpalFinesSuspenseManualPaymentDetails } from '@services/fines/opal-fines-service/types/opal-fines-suspense-manual-payment-details.type';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { OPAL_FINES_CREDITOR_ACCOUNT_TYPES } from '@services/fines/opal-fines-service/constants/opal-fines-creditor-account-types.constant';
import { IOpalFinesSourceMapping } from '@services/fines/opal-fines-service/interfaces/opal-fines-source-mapping.interface';
import { IOpalFinesSuspenseItemHistoryTransaction } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-item-history-transaction.interface';
import { IOpalFinesAccountDefendantDetailsImposition } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-imposition.interface';
import { IOpalFinesDefendantAccountAddress } from '@services/fines/opal-fines-service/interfaces/opal-fines-defendant-account-address.interface';
import { FINES_ACCOUNT_HISTORY_TABLE_DISPLAY } from '../../fines-acc/fines-account-history-table/constants/fines-account-history-table-display.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_LABELS as LABELS } from '../constants/fines-suspense-item-history-labels.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_API_VALUES as API_VALUES } from '../constants/fines-suspense-item-history-api-values.constant';

@Injectable({ providedIn: 'root' })
export class FinesSuspenseItemHistoryDetailsService {
  private readonly utilsService = inject(UtilsService);

  /**
   * Uses the originator reference for unidentified payments and the defendant account number for overpayments.
   *
   * @param details - The automatic-payment layout returned for this transaction.
   * @param sources - Reference mappings used to turn payment-source codes into display names.
   * @returns The automatic-payment description, including the source when one is supplied.
   */
  private formatAutomaticPayment(
    details: OpalFinesSuspenseAutomaticPaymentDetails,
    sources: IOpalFinesSourceMapping[],
  ): string {
    const account = 'originator_reference' in details ? details.originator_reference : details.defendant_account_number;
    return this.joinParts([
      LABELS.autoPayment,
      this.formatLabelValue(LABELS.fields.accountNumber, account),
      this.formatLabelValue(LABELS.fields.source, this.getSourceDisplayName(details.payment_source, sources)),
    ]);
  }

  /**
   * Keeps the defendant section consistent across transfers, repayments to defendants and adjustments.
   *
   * @param details - The transaction's defendant account number and individual or organisation name.
   * @returns Account and name parts in display order, ready to join with other sections.
   */
  private getDefendantDetailsParts(details: IOpalFinesSuspenseDefendantDetails): (string | null)[] {
    return [
      this.formatLabelValue(LABELS.fields.defendant, details.defendant_account_number),
      this.formatPartyName(details.defendant_name),
    ];
  }

  /**
   * Defendant transfers and repayments to defendants share the same Details layout.
   *
   * @param details - The defendant account and name returned for either transaction.
   * @returns The complete defendant description for the history row.
   */
  private formatDefendantTransfer(details: IOpalFinesSuspenseDefendantDetails): string {
    return this.joinParts(this.getDefendantDetailsParts(details));
  }

  /**
   * Keeps adjustment Details in the required defendant, imposition and creditor order.
   *
   * @param details - The defendant, affected imposition and creditor involved in the adjustment.
   * @returns The adjustment description with the shared defendant and creditor sections included.
   */
  private formatAdjustment(details: IOpalFinesSuspenseAdjustmentDetails): string {
    return this.joinParts([
      ...this.getDefendantDetailsParts(details),
      this.formatLabelValue(LABELS.fields.imposition, details.imposition_id),
      ...this.getCreditorDetailsParts(details.creditor_summary, details.creditor_address),
    ]);
  }

  /**
   * Applies the UI's cheque wording while retaining the returned BACS wording.
   *
   * @param details - The third-party creditor, address, payment method and creditor account number.
   * @returns The third-party repayment description in its required display order.
   */
  private formatRepayment(details: IOpalFinesSuspenseRepaymentDetails): string {
    const method =
      details.creditor_payment_method === API_VALUES.paymentMethod.cheque
        ? LABELS.cheque
        : details.creditor_payment_method;
    return this.joinParts([
      ...this.getCreditorDetailsParts(details.creditor_summary, details.creditor_address),
      method,
      this.formatLabelValue(LABELS.fields.minorCreditor, details.creditor_account_number),
    ]);
  }

  /**
   * Reuses the creditor section for cancelled payments, followed by the account number.
   * Major creditors and Central Fund use the generic account label rather than "Minor creditor".
   *
   * @param details - The creditor summary, structured address and account number supplied by the API.
   * @returns The creditor description without a repayment method, which this layout does not supply.
   */
  private formatCreditor(details: IOpalFinesSuspenseCreditorDetails): string {
    const accountLabel =
      details.creditor_summary.creditor_account_type_reference.creditor_account_type ===
      OPAL_FINES_CREDITOR_ACCOUNT_TYPES.minor
        ? LABELS.fields.minorCreditor
        : LABELS.fields.accountNumber;
    return this.joinParts([
      ...this.getCreditorDetailsParts(details.creditor_summary, details.creditor_address),
      this.formatLabelValue(accountLabel, details.creditor_account_number),
    ]);
  }

  /**
   * Prevents missing or blank fields from leaving empty separators in a description.
   * Retained values keep their original whitespace; trimming only identifies blank entries.
   *
   * @param parts - Text parts in the order they should appear, including any missing values.
   * @param separator - Text between visible parts; defaults to the history table's " | " separator.
   * @returns The joined text, or an empty string when no visible parts remain.
   */
  private joinParts(
    parts: (string | null | undefined)[],
    separator: string = FINES_ACCOUNT_HISTORY_TABLE_DISPLAY.partSeparator,
  ): string {
    return parts.filter((part) => part !== null && part !== undefined && part.trim() !== '').join(separator);
  }

  /**
   * Omits an absent value together with its label, while preserving valid numeric zeroes.
   *
   * @param label - The display label without its colon and following space.
   * @param value - The text or number to display; null and empty strings represent missing values.
   * @returns The label and value separated by ": ", or null when the value is missing.
   */
  private formatLabelValue(label: string, value: string | number | null): string | null {
    return value === null || value === '' ? null : `${label}: ${value}`;
  }

  /**
   * Keeps an unrecognised source code visible when reference data has no matching display name.
   *
   * @param code - The payment-source code, or null when no source was supplied.
   * @param sources - Available source codes and their display names.
   * @returns The matching name, the original code when unmapped, or null when the code is null.
   */
  private getSourceDisplayName(code: string | null, sources: IOpalFinesSourceMapping[]): string | null {
    if (code === null) return null;
    return sources.find((source) => source.code === code)?.display_name ?? code;
  }

  /**
   * Uses Opal's shared address filtering so missing lines do not leave extra commas.
   *
   * @param address - The structured creditor address returned by the API.
   * @returns A comma-separated address on one line, or an empty string when all lines are blank or missing.
   */
  private formatAddress(address: IOpalFinesDefendantAccountAddress): string {
    return this.utilsService
      .formatAddress([
        address.address_line_1,
        address.address_line_2,
        address.address_line_3,
        address.address_line_4,
        address.address_line_5,
        address.postcode,
      ])
      .join(', ');
  }

  /**
   * Uses organisation names directly and preserves title, forenames and surname order for individuals.
   *
   * @param party - The defendant name layout selected by its organisation flag.
   * @returns The organisation name or a space-separated individual name with empty parts omitted.
   */
  private formatPartyName(party: IOpalFinesSuspenseDefendantDetails['defendant_name']): string {
    if (party.organisation_flag) return party.organisation_details.organisation_name;
    const individual = party.individual_details;
    return this.joinParts([individual.title, individual.forenames, individual.surname], ' ');
  }

  /**
   * Shares the creditor section between repayments, adjustments and cancelled payments, including the name layout.
   *
   * @param creditor - The creditor summary containing its kind and available individual or organisation name.
   * @param address - The creditor's structured postal address.
   * @returns Type, name and address parts in display order; missing parts are omitted when later joined.
   */
  private getCreditorDetailsParts(
    creditor: IOpalFinesAccountDefendantDetailsImposition['creditor'],
    address: IOpalFinesDefendantAccountAddress,
  ): (string | null)[] {
    const organisation = creditor.minor_creditor_organisation_flag;
    let type: string | null = null;
    let name = creditor.major_creditor_name;
    if (organisation === true) {
      type = LABELS.company;
      name = creditor.company_name?.organisation_name ?? null;
    } else if (organisation === false) {
      type = LABELS.individual;
      const individual = creditor.individual_name;
      name = individual === null ? null : this.joinParts([individual.forenames, individual.surname], ' ');
    }
    return [this.formatLabelValue(LABELS.fields.creditorType, type), name, this.formatAddress(address)];
  }

  /**
   * Credit transfers include a source. Postal orders, cheques and credit transfers include a reference;
   * cash payments include neither field.
   *
   * @param payment - The received-from category, method and optional source and reference for a manual payment.
   * @param sources - Reference mappings for payment-source display names.
   * @returns Ordered payment fields, with null entries left for joinParts to omit.
   */
  private getPaymentDetailsParts(
    payment: IOpalFinesSuspensePaymentDetails,
    sources: IOpalFinesSourceMapping[],
  ): (string | null)[] {
    const receivedFrom =
      payment.received_from === API_VALUES.receivedFrom.thirdParty ? LABELS.thirdParty : payment.received_from;
    const parts = [
      this.formatLabelValue(LABELS.fields.receivedFrom, receivedFrom),
      this.formatLabelValue(LABELS.fields.method, payment.payment_method),
    ];
    if (payment.payment_method === API_VALUES.methods.creditTransfer) {
      parts.push(
        this.formatLabelValue(
          LABELS.fields.source,
          this.getSourceDisplayName(payment.payment_source?.payment_source ?? null, sources),
        ),
      );
    }
    if (API_VALUES.methods.withReference.includes(payment.payment_method)) {
      parts.push(this.formatLabelValue(LABELS.fields.reference, payment.payment_reference));
    }
    return parts;
  }

  /**
   * Displays organisation payers as "Company" and keeps a known payer's name when no address is supplied.
   *
   * @param payer - The returned payer information, or null when none is supplied.
   * @returns Payer type, name and address parts, or an empty array when there are no payer details.
   */
  private getPayerDetailsParts(payer: IOpalFinesSuspensePayerDetails | null): (string | null)[] {
    if (payer === null) return [];
    const type = payer.payer_type === API_VALUES.payer.organisation ? LABELS.company : payer.payer_type;
    return [this.formatLabelValue(LABELS.fields.payer, type), payer.payer_name, payer.payer_address];
  }

  /**
   * The manual-payment layouts share payment fields but supply different context: payer information,
   * relevant text or a court-fee code alongside payer information.
   *
   * @param details - The payer, unidentified-payment or court-fee layout returned for this transaction.
   * @param sources - Reference mappings for any credit-transfer source.
   * @returns The manual-payment description in display order, with missing fields omitted.
   */
  private formatManualPayment(
    details: OpalFinesSuspenseManualPaymentDetails,
    sources: IOpalFinesSourceMapping[],
  ): string {
    const parts: (string | null)[] = [LABELS.manualPayment];
    if ('court_fee_code' in details)
      parts.push(this.formatLabelValue(LABELS.fields.courtFeeCode, details.court_fee_code));
    parts.push(...this.getPaymentDetailsParts(details.payment_details, sources));
    if ('payer_details' in details) parts.push(...this.getPayerDetailsParts(details.payer_details));
    if ('relevant_details' in details) parts.push(details.relevant_details);
    return this.joinParts(parts);
  }

  /**
   * Chooses the formatter from the returned Details layout because one transaction code can represent
   * different layouts. The description is reused by the history row and the creating-transaction summary.
   *
   * @param transaction - The financial transaction containing its type code and nullable Details object.
   * @param sources - Reference mappings for payment-source display names.
   * @returns The display description, or null when Details are absent or the transaction is a transfer to HMCTS/Other.
   */
  public formatTransactionDetails(
    transaction: IOpalFinesSuspenseItemHistoryTransaction,
    sources: IOpalFinesSourceMapping[],
  ): string | null {
    const code = transaction.transaction_type.transaction_type_code;
    if (code === API_VALUES.types.transferOther) return null;
    const details = transaction.details;
    if (details === null) return null;
    if ('payment_details' in details) return this.formatManualPayment(details, sources);
    if ('payment_source' in details) return this.formatAutomaticPayment(details, sources);
    if ('imposition_id' in details) return this.formatAdjustment(details);
    if ('defendant_name' in details) return this.formatDefendantTransfer(details);
    if ('creditor_payment_method' in details) return this.formatRepayment(details);
    if ('creditor_account_number' in details) return this.formatCreditor(details);
    return details.reversal_description;
  }
}
