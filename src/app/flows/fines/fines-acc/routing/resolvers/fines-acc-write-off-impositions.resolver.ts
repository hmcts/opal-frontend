import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { map } from 'rxjs';
import { getOutstandingImpositionBalance } from '../../fines-acc-write-off/utils/get-outstanding-imposition-balance.util';
import { IFinesAccWriteOffImpositionsData } from '../../fines-acc-write-off/interfaces/fines-acc-write-off-impositions-data.interface';

export const finesAccWriteOffImpositionsResolver: ResolveFn<IFinesAccWriteOffImpositionsData> = (route) =>
  inject(OpalFines)
    .getDefendantAccountImpositionsTabData(Number(route.paramMap.get('accountId')))
    .pipe(
      map(({ impositions, version }) => ({
        rows: impositions.filter((row) => getOutstandingImpositionBalance(row) > 0),
        version,
      })),
    );
