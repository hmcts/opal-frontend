export interface IOpalFinesDraftAccountsSummary {
  draft_account_id: number;
  created_at: string;
  submitted_by: string;
  business_unit_id: number;
  validated_at?: string | null;
  validated_by?: string | null;
  account_snapshot: IOpalFinesAccountSnapshot;
  account_type: string;
  account_status: string;
  status_message?: string | null;
  account_number: string;
  account_id?: number | null;
  account_status_date: string;
  submitted_by_name?: string;
}

interface IOpalFinesAccountSnapshot {
  account_type: string;
  created_date: string;
  submitted_by: string;
  approved_date?: string;
  defendant_name: string;
  submitted_by_name: string;
  business_unit_name: string;
  ticket_number?: string | null;
  issuing_authority?: string | null;
  date_of_birth: string | null;
}
