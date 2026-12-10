import { HttpResponse, provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { OpalFileHandlingService } from '@hmcts/opal-frontend-common/services/opal-file-handling-service';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { mount } from 'cypress/angular';
import { of, throwError } from 'rxjs';
import { FINES_PERMISSIONS } from 'src/app/constants/fines-permissions.constant';
import { FinesFinanceUploadVariantBankingFilesComponent } from 'src/app/flows/fines/fines-finance/fines-finance-upload-variant-banking-files/fines-finance-upload-variant-banking-files.component';

export type VariantBankingUploadSetupOptions = {
  permissionIds?: readonly number[];
};

/** Mounts the upload page with controlled permissions and a deterministic upload API response. */
export const setupVariantBankingUploadComponent = ({
  permissionIds = [FINES_PERMISSIONS['upload-variant-banking-files'], FINES_PERMISSIONS['view-interface-files']],
}: VariantBankingUploadSetupOptions = {}) => {
  const uploadInterfaceFile = (file: File) =>
    file.name.endsWith('_03.dat')
      ? throwError(() => new Error('The banking file is invalid.'))
      : of(
          new HttpResponse({
            status: 201,
            body: {
              interface_file_id: 9001,
              source: 'VARIANT_BANKING',
              target: 'OPAL',
              type: 'SOURCE',
              domain: 'FINES',
              status: 'SUCCESS',
              errors: null,
            },
          }),
        );

  return mount(FinesFinanceUploadVariantBankingFilesComponent, {
    providers: [
      provideHttpClient(),
      provideRouter([]),
      {
        provide: GlobalStore,
        useFactory: () => {
          const store = new GlobalStore();
          const userState = structuredClone(OPAL_USER_STATE_MOCK);
          store.setUserState({
            ...userState,
            business_unit_users: [
              {
                ...userState.business_unit_users[0],
                business_unit_id: 77,
                permissions: permissionIds.map((permissionId) => ({
                  permission_id: permissionId,
                  permission_name: `Permission ${permissionId}`,
                })),
              },
            ],
          });
          return store;
        },
      },
      { provide: OpalFileHandlingService, useValue: { uploadInterfaceFile } },
    ],
  });
};
