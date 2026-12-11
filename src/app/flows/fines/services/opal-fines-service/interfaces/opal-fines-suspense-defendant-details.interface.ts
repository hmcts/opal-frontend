import { IOpalFinesCompanyName } from './opal-fines-company-name.interface';
import { IOpalFinesDefendantAccountIndividualDetails } from './opal-fines-defendant-account-individual-details.interface';

export interface IOpalFinesSuspenseDefendantDetails {
  defendant_account_number: number;
  defendant_name: {
    organisation_flag: boolean;
    organisation_details: IOpalFinesCompanyName | null;
    individual_details: Pick<IOpalFinesDefendantAccountIndividualDetails, 'title' | 'forenames' | 'surname'> | null;
  };
}
