import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../../../fines-acc/routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_ROUTING_PATHS } from '../../../fines-acc/routing/constants/fines-acc-routing-paths.constant';
import { FINES_MAC_DEFENDANT_TYPES } from '../../../fines-mac/constants/fines-mac-defendant-types';
import { FINES_ROUTING_PATHS } from '../../../routing/constants/fines-routing-paths.constant';
import { IFinesFpuPublishedAccount } from '../../interfaces/fines-fpu-published-account.interface';
import { IFinesFpuPublishedDraftAccount } from '../../interfaces/fines-fpu-published-draft-account.interface';

/** The snapshot supplies a company name or an individual's name in surname, forenames order. */
function formatName(snapshot: IFinesFpuPublishedDraftAccount['account_snapshot']): string | null {
  const name = snapshot?.defendant_name;
  if (!name) {
    return null;
  }
  if (snapshot.defendant_type?.toLowerCase() === 'company' || (!snapshot.defendant_type && !snapshot.date_of_birth)) {
    return name;
  }
  return name.replace(/^[^,]+(?=,)/u, (surname) => surname.toUpperCase());
}

/**
 * Maps published draft summaries to table rows and builds the Account at a glance route from each live account ID.
 *
 * @param summaries - Published draft accounts and their snapshots.
 * @returns Table rows in input order, with null for absent snapshot fields or a missing live account route.
 */
export function mapFinesFpuPublishedAccounts(
  summaries: readonly IFinesFpuPublishedDraftAccount[],
): IFinesFpuPublishedAccount[] {
  return summaries.map((summary) => {
    const snapshot = summary.account_snapshot;
    const defendantType = snapshot?.defendant_type;
    const defendant =
      defendantType && Object.hasOwn(FINES_MAC_DEFENDANT_TYPES, defendantType)
        ? FINES_MAC_DEFENDANT_TYPES[defendantType as keyof typeof FINES_MAC_DEFENDANT_TYPES]
        : defendantType;

    return {
      draftAccountId: summary.draft_account_id,
      Account: summary.account_number ?? null,
      accountRoute: summary.account_id
        ? [
            '',
            FINES_ROUTING_PATHS.root,
            FINES_ACC_ROUTING_PATHS.root,
            FINES_ACC_ROUTING_PATHS.children.defendant,
            summary.account_id,
            FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details,
          ].join('/')
        : null,
      Name: formatName(snapshot),
      'Ticket number': snapshot?.ticket_number ?? null,
      Defendant: defendant ?? null,
      'Date of birth': snapshot?.date_of_birth ?? null,
      'Address line 1': snapshot?.address_line_1 ?? null,
      'Business unit': snapshot?.business_unit_name ?? null,
      Imposed: snapshot?.amount_imposed ?? null,
    };
  });
}
