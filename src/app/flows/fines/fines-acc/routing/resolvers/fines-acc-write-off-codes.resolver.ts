import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { IOpalFinesWriteOffCode } from '@services/fines/opal-fines-service/interfaces/opal-fines-write-off-code.interface';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { Observable, of } from 'rxjs';

/** Passes the cold catalogue request to the eligible page so it owns loading and retry. */
export const finesAccWriteOffCodesResolver: ResolveFn<Observable<readonly IOpalFinesWriteOffCode[]>> = () =>
  of(inject(OpalFines).getWriteOffCodes(inject(HttpClient)));
