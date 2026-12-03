export interface IFinesAccWriteOffHeading {
  accountId: number;
  allowWriteOffs: boolean;
  statusCode: string | null;
  accountBalance: number | null;
  businessUnitId: number | null;
}
