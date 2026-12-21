import { TestBed } from '@angular/core/testing';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { describe, expect, it } from 'vitest';
import { formatTicketDate } from './fines-fpu-ticket-date.utils';

describe('formatTicketDate', () => {
  it.each([
    ['2026-05-05', '05 May 2026'],
    ['2026-05-05T00:00:00', '05 May 2026 at 00:00'],
    ['2026-05-05T09:07:31', '05 May 2026 at 09:07'],
  ])('preserves the precision of %s', (value, expected) => {
    expect(formatTicketDate(TestBed.inject(DateService), value)).toBe(expected);
  });

  it.each([undefined, null, '', '2026-02-30'])('leaves a missing or invalid date empty (%s)', (value) => {
    expect(formatTicketDate(TestBed.inject(DateService), value)).toBeNull();
  });
});
