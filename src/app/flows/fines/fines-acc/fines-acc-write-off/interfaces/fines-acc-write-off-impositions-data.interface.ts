import { IOpalFinesAccountDefendantDetailsImposition } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-imposition.interface';

export interface IFinesAccWriteOffImpositionsData {
  rows: readonly IOpalFinesAccountDefendantDetailsImposition[];
  version: string | null;
}
