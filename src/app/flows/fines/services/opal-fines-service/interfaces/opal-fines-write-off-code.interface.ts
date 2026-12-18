export interface IOpalFinesWriteOffCode {
  write_off_code_id: string;
  reason_description: string | null;
  category: 'ADMIN' | 'JUDICIAL' | 'SYSTEM' | null;
}
