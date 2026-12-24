import { IDashboardPageConfigurationLink } from '@hmcts/opal-frontend-common/pages/dashboard-page/interfaces';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { FINES_DASHBOARD_ROUTING_PATHS } from '@app/flows/fines/constants/fines-dashboard-routing-paths.constant';
import { FINES_PERMISSIONS } from './fines-permissions.constant';
import { FINES_ROLE_MAPPING_UPLOAD_PATH } from '@app/flows/fines/fines-role-mapping-upload/constants/fines-role-mapping-upload-path.constant';
export const ADMINISTRATION_LINKS: IDashboardPageConfigurationLink[] = [
  {
    id: 'testAdministrationLink',
    text: 'Test Administration Link',
    routerLink: [
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.administration,
    ],
    fragment: null,
    permissionIds: [],
    newTab: false,
    style: null,
  },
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
    newTab: false,
    style: null,
  },
  {
    id: 'roleMappingUploadLink',
    text: 'Upload role mapping file',
    routerLink: ['/', FINES_ROUTING_PATHS.root, FINES_ROLE_MAPPING_UPLOAD_PATH],
    fragment: null,
    permissionIds: [FINES_PERMISSIONS['role-mapping']],
    newTab: false,
    style: null,
  },
];
