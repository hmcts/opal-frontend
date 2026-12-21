export interface IOpalFinesDraftAccountPatchRequestPayload {
  account_status: string;
  /** Legacy draft updates supply the unit. Fixed Penalty upload resolution derives it from the selected draft. */
  business_unit_id?: number;
  reason_text: string | null;
}
