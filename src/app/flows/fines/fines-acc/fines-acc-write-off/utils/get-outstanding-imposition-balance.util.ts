import { IOpalFinesAccountDefendantDetailsImposition } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-imposition.interface';

/** Normalises the signed API balance. An imposition of zero cannot have an outstanding debit. */
export function getOutstandingImpositionBalance({
  balance,
  imposed_amount,
}: IOpalFinesAccountDefendantDetailsImposition): number {
  if (imposed_amount === 0) return 0;

  return imposed_amount < 0 ? -balance : balance;
}
