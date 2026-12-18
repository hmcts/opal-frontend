import { IFinesAccWriteOffImpositionsData } from './fines-acc-write-off-impositions-data.interface';

export interface IFinesAccWriteOffSelection extends IFinesAccWriteOffImpositionsData {
  impositionIds: readonly number[];
}
