import { FINES_DRAFT_ROUTING_PATHS } from '../../fines-draft/routing/constants/fines-draft-routing-paths.constant';
import { FINES_MAC_ROUTING_PATHS } from '../../fines-mac/routing/constants/fines-mac-routing-paths.constant';
import { FINES_ACC_ROUTING_PATHS } from '../../fines-acc/routing/constants/fines-acc-routing-paths.constant';
import { IFinesRoutingPaths } from '@routing/fines/interfaces/fines-routing-paths.interface';
import { FINES_SA_ROUTING_PATHS } from '../../fines-sa/routing/constants/fines-sa-routing-paths.constant';
import { FINES_CON_ROUTING_PATHS } from '../../fines-con/routing/constants/fines-con-routing-paths.constant';
import { FINES_DASHBOARD_ROUTING_PATHS } from '../../constants/fines-dashboard-routing-paths.constant';
import { FINES_REPORTS_ROUTING_PATHS } from '../../fines-reports/routing/constants/fines-reports-routing-paths.constant';
import { FINES_MCI_ROUTING_PATHS } from '../../fines-mci/routing/constants/fines-mci-routing-paths.constant';
import { FINES_AEC_ROUTING_PATHS } from '../../fines-aec/routing/constants/fines-aec-routing-paths.constant';
import { FINES_API_ROUTING_PATHS } from '../../fines-api/routing/constants/fines-api-routing-paths.constant';
import { FINES_FINANCE_ROUTING_PATHS } from '../../fines-finance/routing/constants/fines-finance-routing-paths.constant';
import { FINES_FPU_ROUTING_PATHS } from '../../fines-fpu/routing/constants/fines-fpu-routing-paths.constant';
import { FINES_SUSPENSE_ITEM_ROUTING_PATHS } from '../../fines-suspense-item/routing/constants/fines-suspense-item-routing-paths.constant';

export const FINES_ROUTING_PATHS: IFinesRoutingPaths = {
  root: 'fines',
  children: {
    dashboard: FINES_DASHBOARD_ROUTING_PATHS,
    autoPaymentIn: FINES_API_ROUTING_PATHS,
    mci: FINES_MCI_ROUTING_PATHS,
    mac: FINES_MAC_ROUTING_PATHS,
    draft: FINES_DRAFT_ROUTING_PATHS,
    fpu: FINES_FPU_ROUTING_PATHS,
    acc: FINES_ACC_ROUTING_PATHS,
    sa: FINES_SA_ROUTING_PATHS,
    con: FINES_CON_ROUTING_PATHS,
    reports: FINES_REPORTS_ROUTING_PATHS,
    aec: FINES_AEC_ROUTING_PATHS,
    finance: FINES_FINANCE_ROUTING_PATHS,
    suspenseItem: FINES_SUSPENSE_ITEM_ROUTING_PATHS,
  },
};
