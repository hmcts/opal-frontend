import { FinesFpuResolution } from '../../types/fines-fpu-resolution.type';

export const FINES_FPU_RESOLUTION_OPTIONS: ReadonlyArray<{
  value: FinesFpuResolution;
  label: string;
  detailsLabel: string;
}> = [
  { value: 'furtherAction', label: 'Further action required', detailsLabel: 'Details' },
  { value: 'resolved', label: 'Resolved – no further action required', detailsLabel: 'Details (optional)' },
];
