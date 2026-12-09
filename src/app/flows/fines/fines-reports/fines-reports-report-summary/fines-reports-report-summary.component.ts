import { AsyncPipe, CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OpalFines } from '../../services/opal-fines-service/opal-fines.service';
import { IOpalFinesReportInstance } from '../../services/opal-fines-service/interfaces/opal-fines-report-instance.interface';
import { catchError, defer, map, of, startWith, switchMap } from 'rxjs';

type ReportOverviewState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; instance: IOpalFinesReportInstance; content: Record<string, unknown> | null };

@Component({
  selector: 'app-fines-reports-report-summary',
  imports: [AsyncPipe, CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './fines-reports-report-summary.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesReportsReportSummaryComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly opalFines = inject(OpalFines);
  protected readonly reportTypeId = this.route.parent?.snapshot.paramMap.get('reportTypeId') ?? '';
  protected readonly isCashList = this.reportTypeId === 'cash_list';
  protected readonly isCashTill = this.reportTypeId === 'cash_till';
  protected readonly overview$ = defer(() =>
    this.opalFines.getReportInstance(this.route.snapshot.paramMap.get('reportInstanceId') ?? ''),
  ).pipe(
    switchMap((instance) => {
      if (!instance.is_downloadable) {
        return of({ status: 'ready', instance, content: null } as const);
      }
      return this.opalFines.getReportInstanceContent(instance.instance_id ?? '').pipe(
        map((content): ReportOverviewState => ({ status: 'ready', instance, content })),
        catchError(() => of({ status: 'error' } as const)),
      );
    }),
    catchError(() => of({ status: 'error' } as const)),
    startWith({ status: 'loading' } as const),
  );

  protected getAmount(content: Record<string, unknown> | null): number | null {
    const value = this.isCashList ? content?.['total'] : content?.['totalAmount'];
    return typeof value === 'number' || typeof value === 'string' ? Number(value) : null;
  }

  protected getBusinessUnits(instance: IOpalFinesReportInstance): string {
    return (instance.business_units ?? [])
      .map((unit) => (typeof unit === 'string' ? unit : (unit.business_unit_name ?? unit.name ?? '')))
      .filter(Boolean)
      .join(', ');
  }

  protected getStatus(instance: IOpalFinesReportInstance): string {
    const status = instance.status;
    return typeof status === 'string' ? status : (status?.displayName ?? status?.display_name ?? status?.code ?? '');
  }

  protected getTillNumber(content: Record<string, unknown> | null): string {
    const value = content?.['cashTillNumber'];
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  }

  protected getSource(content: Record<string, unknown> | null, instance: IOpalFinesReportInstance): string {
    const tillType = instance.report_parameters?.['till_type'];
    const source = content?.['source'];
    const parts = [tillType, source].filter((value): value is string => typeof value === 'string' && !!value);
    return parts.join(' - ');
  }
}
