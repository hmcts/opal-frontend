import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { FINES_SUSPENSE_ITEM_ROUTING_PATHS } from 'src/app/flows/fines/fines-suspense-item/routing/constants/fines-suspense-item-routing-paths.constant';

export const SUSPENSE_ROOT = `/${FINES_ROUTING_PATHS.root}/${FINES_SUSPENSE_ITEM_ROUTING_PATHS.root}`;
export const SEARCH_PATH = `${SUSPENSE_ROOT}/${FINES_SUSPENSE_ITEM_ROUTING_PATHS.children.search}`;
export const resultsPath = (reference: string): string =>
  `${SUSPENSE_ROOT}/${FINES_SUSPENSE_ITEM_ROUTING_PATHS.children.results.replace(':suspenseItemId', reference)}`;
