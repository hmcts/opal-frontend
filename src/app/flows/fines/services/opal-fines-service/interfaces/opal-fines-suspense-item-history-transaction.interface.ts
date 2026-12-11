import { OpalFinesSuspenseItemHistoryDetails } from '../types/opal-fines-suspense-item-history-details.type';
import { IOpalFinesSuspenseItemHistoryPostedDetails } from './opal-fines-suspense-item-history-posted-details.interface';

export interface IOpalFinesSuspenseItemHistoryTransaction {
  transaction_id: number;
  transaction_type: {
    transaction_type_code: string;
    transaction_type_display_name: string;
  };
  posted_details: IOpalFinesSuspenseItemHistoryPostedDetails;
  amount: number | null;
  details: OpalFinesSuspenseItemHistoryDetails | null;
}
