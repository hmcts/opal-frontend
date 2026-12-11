export interface IOpalFinesTill {
  interface_job_id?: number | string | null;
  till_id: number | string;
  business_unit_id: number;
  till_number: number;
  errors: number;
  file_name?: string;
  source?: string;
  amount: number | string;
  business_unit_name: string;
  processed_by: string;
  date_processed?: string;
  payments_count?: number;
}
