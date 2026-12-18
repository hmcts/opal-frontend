import { OPAL_FINES_CREDITOR_ACCOUNT_TYPES } from '@services/fines/opal-fines-service/constants/opal-fines-creditor-account-types.constant';
import { IOpalFinesAccountDefendantDetailsImposition } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-imposition.interface';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { FINES_ACC_ROUTING_PATHS } from '../../routing/constants/fines-acc-routing-paths.constant';
import { FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS } from '../../routing/constants/fines-acc-minor-creditor-routing-paths.constant';
import { FINES_ACC_MAJOR_CREDITOR_ROUTING_PATHS } from '../../routing/constants/fines-acc-major-creditor-routing-paths.constant';

const CREDITOR_KINDS = {
  [OPAL_FINES_CREDITOR_ACCOUNT_TYPES.major]: 'major',
  [OPAL_FINES_CREDITOR_ACCOUNT_TYPES.minor]: 'minor',
  [OPAL_FINES_CREDITOR_ACCOUNT_TYPES.centralFund]: null,
} as const;

/** Resolves the creditor display name and details link used by both Impositions tables. */
export function mapImpositionCreditor(apiImposition: IOpalFinesAccountDefendantDetailsImposition) {
  const creditorAccountId = apiImposition.creditor.creditor_account_id;
  const creditor = apiImposition.creditor;
  const accountType = creditor.creditor_account_type_reference.creditor_account_type;
  // Major creditors supply their name directly; Central Fund supplies a company name.
  let creditorName = creditor.major_creditor_name ?? creditor.company_name?.organisation_name;

  if (creditor.minor_creditor_organisation_flag === true) {
    // Minor creditor organisations use the company name.
    creditorName = creditor.company_name?.organisation_name;
  } else if (creditor.minor_creditor_organisation_flag === false) {
    // Minor creditor individuals use their forenames, when supplied, and surname.
    const individual = creditor.individual_name;
    creditorName = individual ? [individual.forenames, individual.surname].filter(Boolean).join(' ') : undefined;
  }

  // Treat blank names as missing, then fall back to the account-type display name and creditor account ID.
  const creditorDisplay =
    creditorName?.trim() ||
    creditor.creditor_account_type_reference.creditor_account_display_name ||
    creditorAccountId.toString();
  const routes = {
    MJ: FINES_ACC_MAJOR_CREDITOR_ROUTING_PATHS,
    MN: FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS,
  };

  const kind = CREDITOR_KINDS[accountType];
  const route = accountType === OPAL_FINES_CREDITOR_ACCOUNT_TYPES.centralFund ? null : routes[accountType];
  const routerLink = route
    ? `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${route.root}/${creditorAccountId}/${route.children.details}`
    : null;

  return { display: creditorDisplay, kind, routerLink };
}
