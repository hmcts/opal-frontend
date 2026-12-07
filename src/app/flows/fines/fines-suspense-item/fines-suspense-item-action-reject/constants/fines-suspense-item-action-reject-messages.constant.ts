import { FINES_SUSPENSE_ITEM_ACTIONS } from '../../constants/fines-suspense-item-actions.constant';
import { TFinesSuspenseItemAction } from '../../types/fines-suspense-item-action.type';

export const FINES_SUSPENSE_ITEM_ACTION_REJECT_MESSAGES = {
  [FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant]: {
    heading: 'You cannot transfer to the defendant from this suspense item',
    reason: 'There is no money to transfer.',
  },
  [FINES_SUSPENSE_ITEM_ACTIONS.transferToHmctsOrOther]: {
    heading: 'You cannot transfer to HMCTS/Other from this suspense item',
    reason: 'There is no money to transfer.',
  },
  [FINES_SUSPENSE_ITEM_ACTIONS.repayToDefendant]: {
    heading: 'You cannot repay to the defendant from this suspense item',
    reason: 'There is no money to repay.',
  },
  [FINES_SUSPENSE_ITEM_ACTIONS.repayToThirdParty]: {
    heading: 'You cannot repay to a third party from this suspense item',
    reason: 'There is no money to repay.',
  },
  [FINES_SUSPENSE_ITEM_ACTIONS.reverse]: {
    heading: 'You cannot reverse this suspense item',
    reason: 'There is no money to reverse.',
  },
} as const satisfies Record<TFinesSuspenseItemAction, { heading: string; reason: string }>;
