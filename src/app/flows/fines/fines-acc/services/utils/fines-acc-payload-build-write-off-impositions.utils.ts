import { TOpalFinesWriteOffRequest } from '@services/fines/opal-fines-service/types/opal-fines-write-off-request.type';
import { IFinesAccWriteOffAmountValues } from '../../fines-acc-write-off/fines-acc-write-off-amount/interfaces/fines-acc-write-off-amount-values.interface';

/** Maps validated write-off values to the Fines API request. */
export function buildWriteOffImpositionsPayload(input: IFinesAccWriteOffAmountValues): TOpalFinesWriteOffRequest {
  const body = {
    category: input.category,
    write_off_code_id: input.reasonCode,
    write_off_details: input.details,
  };
  if (input.type === 'full') return { ...body, action_type: 'full' };

  const [first, ...other] = input.amounts;
  if (!first) throw new Error('Partial write-off requires a selection.');
  const toWireAmount = ({ impositionId, amount }: IFinesAccWriteOffAmountValues['amounts'][number]) => ({
    imposition_id: impositionId,
    write_off_amount: Number(amount),
  });
  return { ...body, action_type: 'partial', impositions: [toWireAmount(first), ...other.map(toWireAmount)] };
}
