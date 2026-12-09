export interface IOpalFinesAllocateTillsRequest {
  tills: { till_id: number | string; business_unit_id: number }[];
}
