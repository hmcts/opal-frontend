import { IOpalFinesCompanyName } from './opal-fines-company-name.interface';
import { IOpalFinesDefendantAccountIndividualDetails } from './opal-fines-defendant-account-individual-details.interface';

export interface IOpalFinesSuspenseDefendantDetails {
  defendant_account_number: number;
  defendant_name:
    | {
        party_id: string;
        organisation_flag: true;
        organisation_details: IOpalFinesCompanyName;
      }
    | {
        party_id: string;
        organisation_flag: false;
        individual_details: Pick<IOpalFinesDefendantAccountIndividualDetails, 'title' | 'forenames' | 'surname'>;
      };
}
