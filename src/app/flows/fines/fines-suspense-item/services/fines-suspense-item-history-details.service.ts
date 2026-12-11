import { inject, Injectable } from '@angular/core';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { IOpalFinesSourceMapping } from '@services/fines/opal-fines-service/interfaces/opal-fines-source-mapping.interface';
import { IOpalFinesSuspenseItemHistoryTransaction } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-item-history-transaction.interface';
import { OpalFinesSuspenseManualPaymentDetails } from '@services/fines/opal-fines-service/types/opal-fines-suspense-item-history-details.type';
import { IOpalFinesSuspensePaymentDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-payment-details.interface';
import { IOpalFinesSuspensePayerDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-payer-details.interface';
import { IOpalFinesSuspenseDefendantDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-defendant-details.interface';
import { IOpalFinesSuspenseAutomaticPaymentDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-automatic-payment-details.interface';
import { IOpalFinesSuspenseRepaymentDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-repayment-details.interface';
import { IOpalFinesSuspenseAdjustmentDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-adjustment-details.interface';
import { IOpalFinesAccountDefendantDetailsImposition } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-imposition.interface';
import { IOpalFinesDefendantAccountAddress } from '@services/fines/opal-fines-service/interfaces/opal-fines-defendant-account-address.interface';
import { FINES_ACCOUNT_HISTORY_TABLE_DISPLAY } from '../../fines-acc/fines-account-history-table/constants/fines-account-history-table-display.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_LABELS as LABELS } from '../constants/fines-suspense-item-history-labels.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_API_VALUES as API_VALUES } from '../constants/fines-suspense-item-history-api-values.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_FORMATTING as FORMATTING } from '../constants/fines-suspense-item-history-formatting.constant';

@Injectable({ providedIn: 'root' })
export class FinesSuspenseItemHistoryDetailsService {
  private readonly utilsService = inject(UtilsService);

  private formatAutomaticPayment(
    details: IOpalFinesSuspenseAutomaticPaymentDetails,
    code: string,
    sources: IOpalFinesSourceMapping[],
  ): string {
    const account =
      code === API_VALUES.types.unidentified ? details.originator_reference : details.defendant_account_number;
    return this.joinParts([
      LABELS.autoPayment,
      this.formatLabelValue(LABELS.fields.accountNumber, account),
      this.formatLabelValue(LABELS.fields.source, this.getSourceDisplayName(details.payment_source, sources)),
    ]);
  }

  private getDefendantDetailsParts(details: IOpalFinesSuspenseDefendantDetails): (string | null)[] {
    return [
      this.formatLabelValue(LABELS.fields.defendant, details.defendant_account_number),
      this.formatPartyName(details.defendant_name),
    ];
  }

  private formatDefendantTransfer(details: IOpalFinesSuspenseDefendantDetails): string {
    return this.joinParts(this.getDefendantDetailsParts(details));
  }

  private formatAdjustment(details: IOpalFinesSuspenseAdjustmentDetails): string {
    return this.joinParts([
      ...this.getDefendantDetailsParts(details),
      this.formatLabelValue(LABELS.fields.imposition, details.imposition_id),
      ...this.getCreditorDetailsParts(details.creditor_summary, details.creditor_address),
    ]);
  }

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

  private joinParts(
    parts: (string | null | undefined)[],
    separator: string = FINES_ACCOUNT_HISTORY_TABLE_DISPLAY.partSeparator,
  ): string {
    return parts.filter((part) => part !== null && part !== undefined && part.trim() !== '').join(separator);
  }

  private formatLabelValue(label: string, value: string | number | null): string | null {
    return value === null || value === '' ? null : `${label}${FORMATTING.labelSeparator}${value}`;
  }

  private getSourceDisplayName(code: string | null, sources: IOpalFinesSourceMapping[]): string | null {
    if (code === null) return null;
    return sources.find((source) => source.code === code)?.display_name ?? code;
  }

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
      .join(FORMATTING.addressSeparator);
  }

  private formatPartyName(party: IOpalFinesSuspenseDefendantDetails['defendant_name']): string {
    if (party.organisation_flag) return party.organisation_details?.organisation_name ?? '';
    const individual = party.individual_details;
    return individual === null
      ? ''
      : this.joinParts([individual.title, individual.forenames, individual.surname], FORMATTING.nameSeparator);
  }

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
      name =
        individual === null
          ? null
          : this.joinParts([individual.forenames, individual.surname], FORMATTING.nameSeparator);
    }
    return [this.formatLabelValue(LABELS.fields.creditorType, type), name, this.formatAddress(address)];
  }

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

  private getPayerDetailsParts(payer: IOpalFinesSuspensePayerDetails | null): (string | null)[] {
    if (payer === null) return [];
    const type = payer.payer_type === API_VALUES.payer.organisation ? LABELS.company : payer.payer_type;
    const defendant = payer.defendant_details;
    let name = payer.payer_name;
    let address = payer.payer_address;
    if (defendant !== null) {
      name = this.formatPartyName({
        organisation_flag: defendant.party_details.organisation_flag,
        organisation_details: defendant.party_details.organisation_details ?? null,
        individual_details: defendant.party_details.individual_details ?? null,
      });
      address = this.formatAddress(defendant.address);
    }
    return [this.formatLabelValue(LABELS.fields.payer, type), name, address];
  }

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
  /** Formats the documented Details shape once for history and later summary reuse. */
  public formatTransactionDetails(
    transaction: IOpalFinesSuspenseItemHistoryTransaction,
    sources: IOpalFinesSourceMapping[],
  ): string | null {
    const code = transaction.transaction_type.transaction_type_code;
    if (API_VALUES.excludedTypes.includes(code) || code === API_VALUES.types.transferOther) return null;
    const details = transaction.details;
    if (details === null) return null;
    if ('payment_details' in details) return this.formatManualPayment(details, sources);
    if ('payment_source' in details) return this.formatAutomaticPayment(details, code, sources);
    if ('imposition_id' in details) return this.formatAdjustment(details);
    if ('defendant_name' in details) return this.formatDefendantTransfer(details);
    if ('creditor_payment_method' in details) return this.formatRepayment(details);
    if ('reversal_description' in details) return details.reversal_description || null;
    return null;
  }
}
