import { IOpalFinesSuspenseItemHistoryPostedDetails } from './opal-fines-suspense-item-history-posted-details.interface';

export interface IOpalFinesSuspenseItemHistoryNote {
  note: {
    record_type: string;
    record_id: string;
    note_text: string;
    note_type: string;
  };
  posted_details: IOpalFinesSuspenseItemHistoryPostedDetails;
}
