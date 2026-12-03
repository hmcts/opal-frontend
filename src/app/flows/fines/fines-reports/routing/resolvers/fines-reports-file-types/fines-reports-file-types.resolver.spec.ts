import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IOpalFinesFileTypeMapping } from '@services/fines/opal-fines-service/interfaces/opal-fines-file-type-mapping.interface';
import { finesReportsFileTypesResolver } from './fines-reports-file-types.resolver';

describe('finesReportsFileTypesResolver', () => {
  const getFileTypeMappings = vi.fn();
  const resolve = () =>
    firstValueFrom(
      TestBed.runInInjectionContext(() =>
        finesReportsFileTypesResolver({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
      ) as Observable<IOpalFinesFileTypeMapping[]>,
    );

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: OpalFines, useValue: { getFileTypeMappings } }],
    });
  });

  it('resolves file-type labels and media types without discarding formats', async () => {
    const mappings = [
      { code: 'CSV', display_name: 'CSV', mime_type: 'text/csv' },
      { code: 'PDF', display_name: 'PDF document', mime_type: 'application/pdf' },
    ];
    getFileTypeMappings.mockReturnValue(of(mappings));

    expect(await resolve()).toBe(mappings);
  });

  it('propagates mapping errors through the existing route error handling', async () => {
    const error = new Error('Mappings unavailable');
    getFileTypeMappings.mockReturnValue(throwError(() => error));

    await expect(resolve()).rejects.toBe(error);
  });
});
