/** Draft account IDs returned by the proposed bulk PATCH endpoint. */
export interface IOpalFinesDraftAccountsBulkPatchResponse {
  successfully_processed: number[];
  failed_to_process: number[];
}
