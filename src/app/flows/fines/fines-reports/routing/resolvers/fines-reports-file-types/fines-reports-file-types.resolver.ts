import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IOpalFinesFileTypeMapping } from '@services/fines/opal-fines-service/interfaces/opal-fines-file-type-mapping.interface';

export const finesReportsFileTypesResolver: ResolveFn<IOpalFinesFileTypeMapping[]> = () =>
  inject(OpalFines).getFileTypeMappings();
