type WriteOffImposition = { imposition_id: number; write_off_amount: number };

export type TOpalFinesWriteOffRequest = {
  category: 'ADMIN' | 'JUDICIAL';
  write_off_code_id: string;
  write_off_details: string;
} & (
  | { action_type: 'full'; impositions?: never }
  | { action_type: 'partial'; impositions: readonly [WriteOffImposition, ...WriteOffImposition[]] }
);
