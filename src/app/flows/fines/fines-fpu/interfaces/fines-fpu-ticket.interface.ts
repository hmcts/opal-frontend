import { IFinesMacAddAccountPayload } from '../../fines-mac/services/fines-mac-payload/interfaces/fines-mac-payload-add-account.interfaces';
import { IFinesMacAccountTimelineData } from '../../fines-mac/services/fines-mac-payload/interfaces/fines-mac-payload-account-timeline-data.interface';

/** A retrieved ticket with the identity and ETag required for a conditional PATCH. */
export interface IFinesFpuTicket extends Omit<IFinesMacAddAccountPayload, 'timeline_data'> {
  draft_account_id: number;
  version: string;
  timeline_data: (IFinesMacAccountTimelineData | null)[] | null;
}
