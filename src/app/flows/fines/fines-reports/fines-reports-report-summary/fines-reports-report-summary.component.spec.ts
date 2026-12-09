import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { OpalFines } from '../../services/opal-fines-service/opal-fines.service';
import { FinesReportsReportSummaryComponent } from './fines-reports-report-summary.component';

describe('FinesReportsReportSummaryComponent', () => {
  let component: FinesReportsReportSummaryComponent;
  let fixture: ComponentFixture<FinesReportsReportSummaryComponent>;
  const opalFines = {
    getReportInstance: vi.fn(),
    getReportInstanceContent: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    opalFines.getReportInstance.mockReturnValue(
      of({
        instance_id: 123,
        name: 'Cash list report - Manual - MCI (9005)',
        requested_at: '2026-06-08T09:15:00Z',
        requested_by: { name: 'Finance officer' },
        business_units: [{ business_unit_name: 'Camden and Islington' }, 'Westminster'],
        status: { displayName: 'Ready' },
        number_of_records: 2,
        is_downloadable: true,
      }),
    );
    opalFines.getReportInstanceContent.mockReturnValue(of({ total: 125.5 }));
    await TestBed.configureTestingModule({
      imports: [FinesReportsReportSummaryComponent],
      providers: [
        provideRouter([]),
        { provide: OpalFines, useValue: opalFines },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ reportInstanceId: '123' }) },
            parent: { snapshot: { paramMap: convertToParamMap({ reportTypeId: 'cash_list' }) } },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FinesReportsReportSummaryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the Cash List title, record count and total from the generated report', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Cash list report - Manual - MCI (9005)');
    expect(text).toContain('No of records');
    expect(text).toContain('2');
    expect(text).toContain('£125.50');
    expect(text).toContain('Camden and Islington, Westminster');
    expect(text).toContain('Finance officer');
    expect(text).toContain('Ready');
    expect(opalFines.getReportInstance).toHaveBeenCalledWith('123');
    expect(opalFines.getReportInstanceContent).toHaveBeenCalledWith(123);
    expect(fixture.nativeElement.querySelector('a')?.textContent).toContain('Back to reports');
  });

  it('shows a load error when the report instance cannot be retrieved', () => {
    opalFines.getReportInstance.mockReturnValue(throwError(() => new Error('Request failed')));
    fixture = TestBed.createComponent(FinesReportsReportSummaryComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('The report could not be loaded. Try again.');
  });

  it('shows a load error if generated report content cannot be retrieved', () => {
    opalFines.getReportInstanceContent.mockReturnValue(throwError(() => new Error('Content failed')));
    fixture = TestBed.createComponent(FinesReportsReportSummaryComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('The report could not be loaded. Try again.');
  });

  it('shows the general section while report generation is in progress', () => {
    fixture.destroy();
    vi.clearAllMocks();
    opalFines.getReportInstance.mockReturnValue(
      of({
        instance_id: 123,
        name: 'Cash list report - Manual - MCI (9005)',
        number_of_records: 2,
        is_downloadable: false,
      }),
    );
    fixture = TestBed.createComponent(FinesReportsReportSummaryComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('General');
    expect(opalFines.getReportInstanceContent).not.toHaveBeenCalled();
  });

  it('shows allocated Cash Till criteria from report content', () => {
    const route = TestBed.inject(ActivatedRoute);
    Object.defineProperty(route.parent!.snapshot, 'paramMap', {
      value: convertToParamMap({ reportTypeId: 'cash_till' }),
    });
    opalFines.getReportInstance.mockReturnValue(
      of({
        instance_id: 124,
        name: 'Cash till report - Allocated (9005)',
        number_of_records: 2,
        is_downloadable: true,
        report_parameters: { till_type: 'Manual' },
      }),
    );
    opalFines.getReportInstanceContent.mockReturnValue(
      of({
        cashTillNumber: '9005',
        source: 'MCI',
        totalAmount: 125.5,
      }),
    );
    fixture = TestBed.createComponent(FinesReportsReportSummaryComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Cash till report - Allocated (9005)');
    expect(text).toContain('Allocated');
    expect(text).toContain('9005');
    expect(text).toContain('Manual - MCI');
    expect(text).toContain('£125.50');
  });

  it('preserves the existing overview placeholder for other report types', () => {
    fixture.destroy();
    vi.clearAllMocks();
    const route = TestBed.inject(ActivatedRoute);
    Object.defineProperty(route.parent!.snapshot, 'paramMap', {
      value: convertToParamMap({ reportTypeId: 'operational_report_payment' }),
    });
    fixture = TestBed.createComponent(FinesReportsReportSummaryComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('This page is not available yet.');
    expect(opalFines.getReportInstance).not.toHaveBeenCalled();
  });
});
