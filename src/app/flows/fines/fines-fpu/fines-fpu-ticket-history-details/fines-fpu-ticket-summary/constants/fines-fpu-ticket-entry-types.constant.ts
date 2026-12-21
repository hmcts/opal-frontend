import { FINES_ORIGINATOR_TYPES } from '../../../../constants/fines-originator-types.constant';

export const FINES_FPU_TICKET_ENTRY_TYPES: Readonly<Record<string, string>> = {
  ...FINES_ORIGINATOR_TYPES,
  FP: 'Fixed penalty',
  TFO: 'Transfer in (from another business unit)',
};
