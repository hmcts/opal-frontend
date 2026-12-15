import { IDashboardLink } from '@app/pages/dashboard/interfaces/dashboard-link.interface';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { FINES_PERMISSIONS } from 'src/app/constants/fines-permissions.constant';
import { RELEASE_1D_AUTO_ENFORCEMENT_CONFIG_FEATURE_FLAG } from '@app/flows/fines/constants/release-feature-flags.constant';
export const ADMINISTRATION_LINKS: IDashboardLink[] = [
  {
    id: 'autoEnforcementConfigurationLink',
    text: 'Auto-enforcement configuration',
    routerLink: [
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_ROUTING_PATHS.children.aec.root,
      FINES_ROUTING_PATHS.children.aec.children['config'],
    ],
    fragment: null,
    permissionIds: [FINES_PERMISSIONS['auto-enforcement']],
    featureFlag: RELEASE_1D_AUTO_ENFORCEMENT_CONFIG_FEATURE_FLAG,
    newTab: false,
    style: null,
  },
];
