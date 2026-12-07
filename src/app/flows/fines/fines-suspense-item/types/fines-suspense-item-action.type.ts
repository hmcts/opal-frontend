import { FINES_SUSPENSE_ITEM_ACTIONS } from '../constants/fines-suspense-item-actions.constant';

export type TFinesSuspenseItemAction = (typeof FINES_SUSPENSE_ITEM_ACTIONS)[keyof typeof FINES_SUSPENSE_ITEM_ACTIONS];
