import { IOpalFinesSuspenseItemSummary } from '../interfaces/opal-fines-suspense-item-summary.interface';

export type OpalFinesSuspenseItemSummaryResponse =
  | IOpalFinesSuspenseItemSummary
  | {
      suspense_item_id: null;
      suspense_item_number: null;
      business_unit_details: null;
      created_date: null;
      suspense_item_type: null;
      balance: null;
    };
