export interface IFinesMacPayloadAccountSnapshot {
  defendant_name: string;
  date_of_birth: string;
  created_date: string;
  account_type: string;
  submitted_by: string;
  submitted_by_name: string;
  business_unit_name: string;
  ticket_number?: string | null;
  issuing_authority?: string | null;
}
