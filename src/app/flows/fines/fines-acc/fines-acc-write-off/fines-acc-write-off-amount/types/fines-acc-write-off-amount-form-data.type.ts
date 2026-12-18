export type TFinesAccWriteOffAmountFormData = Partial<
  {
    facc_write_off_reason: 'ADMIN' | 'JUDICIAL' | null;
    facc_write_off_category: string;
    facc_write_off_details: string;
  } & Record<`facc_write_off_amount_${number}`, string>
>;
