import { OPAL_FINES_SOURCE_MAPPINGS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-source-mappings.mock';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { IOpalFinesInterfaceJobSummary } from '@services/fines/opal-fines-service/interfaces/opal-fines-interface-job-summary.interface';
import { IOpalFinesTill } from '@services/fines/opal-fines-service/interfaces/opal-fines-till.interface';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mapAllocateData } from './fines-api-payload-map-allocate.utils';

const sourceLabels = new Map(OPAL_FINES_SOURCE_MAPPINGS_MOCK.map(({ code, display_name }) => [code, display_name]));

const buildTill = (overrides: Partial<IOpalFinesTill> = {}): IOpalFinesTill => ({
  till_id: 101,
  business_unit_id: 77,
  till_number: 7,
  errors: 0,
  file_name: 'payments.dat',
  source: 'NATWEST',
  amount: '1234.50',
  business_unit_name: 'BU Alpha',
  processed_by: 'original.operator',
  date_processed: '2026-09-22T13:31:27.270Z',
  ...overrides,
});

const buildJob = (id: number, businessUnit: string): IOpalFinesInterfaceJobSummary => ({
  interface_job_id: id,
  interface_file_id: id + 1000,
  file_name: `payments-${id}.dat`,
  business_unit_name: businessUnit,
  source: 'NATWEST',
  status: 'PROCESSING',
  created_datetime: '2026-09-22T13:31:27.270Z',
  completed_datetime: null,
});

describe('mapAllocateData', () => {
  let dateService: DateService;
  let parsedDate: ReturnType<DateService['getFromIso']>;

  beforeEach(() => {
    parsedDate = {
      isValid: true,
      toMillis: vi.fn().mockReturnValue(1790083887270),
      setLocale: vi.fn().mockReturnValue({}),
    } as unknown as ReturnType<DateService['getFromIso']>;
    dateService = {
      getFromIso: vi.fn().mockReturnValue(parsedDate),
      toFormat: vi.fn().mockReturnValue('22 September 2026 at 14:31'),
    } as unknown as DateService;
  });

  const map = (tills: IOpalFinesTill[], jobs: IOpalFinesInterfaceJobSummary[] = []) =>
    mapAllocateData({ interface_jobs: jobs }, { tills }, dateService, sourceLabels);

  it('uses backend display names and retains unknown codes when the mapping is empty', () => {
    const tills = { tills: [buildTill({ source: ' natwest ' })] };
    const jobs = { interface_jobs: [] };
    expect(mapAllocateData(jobs, tills, dateService, new Map([['NATWEST', 'Updated bank name']])).tills[0].Source).toBe(
      'Updated bank name',
    );
    expect(mapAllocateData(jobs, tills, dateService, new Map()).tills[0].Source).toBe(' natwest ');
  });

  it('keeps till selection IDs distinct from summary job IDs', () => {
    const row = map([buildTill({ interface_job_id: '9007199254740993' })]).tills[0];
    expect(row.tillId).toBe('101');
    expect(row['interfaceJobId']).toBe('9007199254740993');
  });

  it('maps successful empty responses to the empty display state', () => {
    expect(map([])).toEqual({ processingTotal: 0, processingByBusinessUnit: [], tills: [] });
  });

  it('counts all files above the Process cap and orders business units alphabetically', () => {
    const jobs = Array.from({ length: 502 }, (_, index) => buildJob(index, index < 501 ? 'BU Beta' : 'BU Alpha'));
    const original = structuredClone(jobs);
    const data = map([], jobs);
    expect(data.processingTotal).toBe(502);
    expect(data.processingByBusinessUnit).toEqual([
      { businessUnitName: 'BU Alpha', count: 1 },
      { businessUnitName: 'BU Beta', count: 501 },
    ]);
    expect(jobs).toEqual(original);
  });

  it('maps supplied values and formats the till creation timestamp using the existing date convention', () => {
    expect(map([buildTill()]).tills[0]).toEqual({
      tillId: '101',
      interfaceJobId: null,
      businessUnitId: 77,
      'Till number': 7,
      Errors: 0,
      Filename: 'payments.dat',
      Source: 'NatWest',
      Amount: 1234.5,
      'Business Unit': 'BU Alpha',
      'Processed by': 'original.operator',
      'Date processed': 1790083887270,
      dateProcessedDisplay: '22 September 2026 at 14:31',
    });
    expect(dateService.getFromIso).toHaveBeenCalledWith('2026-09-22T13:31:27.270Z');
    expect(parsedDate.setLocale).toHaveBeenCalledWith('en-gb');
    expect(dateService.toFormat).toHaveBeenCalledWith(expect.anything(), "dd MMMM yyyy 'at' HH:mm");
  });

  it('retains all tills in backend order with distinct IDs for the same visible till number', () => {
    const tills = Array.from({ length: 502 }, (_, index) => buildTill({ till_id: 1000 - index, till_number: 7 }));
    const original = structuredClone(tills);
    const rows = map(tills).tills;
    expect(rows).toHaveLength(502);
    expect(rows[0].tillId).toBe('1000');
    expect(rows[1].tillId).toBe('999');
    expect(rows.at(-1)?.tillId).toBe('499');
    expect(tills).toEqual(original);
  });

  it.each([
    ['ALLPAY', 'allpay'],
    ['NATWEST', 'NatWest'],
    ['BTECKOH', 'British Telecom'],
    ['BARCLAYCARD', 'Barclaycard'],
    ['DWP', 'DWP/AEA'],
    [' natwest ', 'NatWest'],
    ['NEW_SOURCE', 'NEW_SOURCE'],
  ])('maps source %s to %s', (source, expected) => {
    expect(map([buildTill({ source })]).tills[0]['Source']).toBe(expected);
  });

  it.each([undefined, ''])('shows unavailable optional cells for %s', (value) => {
    const row = map([
      buildTill({
        file_name: value,
        source: value,
      }),
    ]).tills[0];
    expect(row['Filename']).toBe('—');
    expect(row['Source']).toBe('—');
    expect(row['Errors']).toBe(0);
  });

  it.each([undefined, ''])('shows an unavailable date for %s', (date_processed) => {
    const row = map([buildTill({ date_processed })]).tills[0];
    expect(row['Date processed']).toBe(0);
    expect(row.dateProcessedDisplay).toBe('—');
    expect(dateService.getFromIso).not.toHaveBeenCalled();
    expect(dateService.toFormat).not.toHaveBeenCalled();
  });

  it('shows an unavailable date for an invalid timestamp', () => {
    vi.mocked(dateService.getFromIso).mockReturnValue({
      ...parsedDate,
      isValid: false,
    } as ReturnType<DateService['getFromIso']>);
    const row = map([buildTill({ date_processed: 'invalid' })]).tills[0];
    expect(row['Date processed']).toBe(0);
    expect(row.dateProcessedDisplay).toBe('—');
    expect(dateService.getFromIso).toHaveBeenCalledWith('invalid');
    expect(parsedDate.toMillis).not.toHaveBeenCalled();
    expect(parsedDate.setLocale).not.toHaveBeenCalled();
    expect(dateService.toFormat).not.toHaveBeenCalled();
  });

  it.each([0, 1234, 1234.5, -20, '1234.50'])('maps amount %s to a numeric sort and display value', (amount) => {
    expect(map([buildTill({ amount })]).tills[0]['Amount']).toBe(Number(amount));
  });

  it('preserves a large string ID and the supplied message count/operator', () => {
    const row = map([buildTill({ till_id: '9223372036854775807', errors: 3, processed_by: 'processing-service' })])
      .tills[0];
    expect(row.tillId).toBe('9223372036854775807');
    expect(row['Errors']).toBe(3);
    expect(row['Processed by']).toBe('processing-service');
  });

  it.each([0, Number.MAX_SAFE_INTEGER, '0007', '9223372036854775807'])(
    'preserves the valid boundary or digit-only till ID %s',
    (till_id) => {
      expect(map([buildTill({ till_id })]).tills[0].tillId).toBe(String(till_id));
    },
  );

  it.each([undefined, null])('does not invent zero errors for a malformed response containing %s', (errors) => {
    // Deliberately violate the API contract to exercise the runtime fallback without widening the response type.
    const till = { ...buildTill(), errors } as unknown as IOpalFinesTill;
    expect(map([till]).tills[0]['Errors']).toBeNull();
  });

  it.each(['', 'invalid', '-1', '1.5', ' 7 ', -1, 1.5, Number.MAX_SAFE_INTEGER + 1, NaN, Infinity, undefined])(
    'rejects unusable till ID %s',
    (id) => {
      const till = { ...buildTill(), till_id: id } as IOpalFinesTill;
      expect(() => map([till])).toThrow('Invalid till identifier');
      expect(dateService.getFromIso).not.toHaveBeenCalled();
    },
  );
});
