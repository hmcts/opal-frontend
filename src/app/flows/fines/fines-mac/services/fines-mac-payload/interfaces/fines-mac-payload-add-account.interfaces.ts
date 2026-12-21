import { IOpalFinesVersion } from 'src/app/flows/fines/services/opal-fines-service/interfaces/opal-fines-version.interface';
import { IFinesMacPayloadAccountSnapshot } from './fines-mac-payload-account-snapshot.interface';
import { IFinesMacAccountTimelineData } from './fines-mac-payload-account-timeline-data.interface';
import { IFinesMacPayloadAccount } from './fines-mac-payload-account.interface';
import { FinesMacPayloadSource } from '../types/fines-mac-payload-source.type';

export interface IFinesMacAddAccountPayload extends IOpalFinesVersion {
  business_unit_id: number | null;
  submitted_by: string | null;
  submitted_by_name: string | null;
  account: IFinesMacPayloadAccount; // Replace 'any' with the actual type of accountPayload if known
  account_type: string | null;
  account_status: string | null;
  account_status_message: string | null;
  status_message?: string | null;
  timeline_data: IFinesMacAccountTimelineData[];
  draft_account_id: number | null;
  created_at: string | null;
  account_snapshot: IFinesMacPayloadAccountSnapshot | null;
  account_status_date: string | null;
  source: FinesMacPayloadSource | null;
}
