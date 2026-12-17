/** A draft account update in the proposed bulk PATCH request. */
export interface IOpalFinesDraftAccountsBulkPatchRequestItem {
  draftAccountId: number;
  accountStatus: string;
  reasonText: string | null;
  timelineData: null;
}
