import { describe, expect, it } from 'vitest';
import {
  createSuspenseItemReferenceControl,
  normaliseSuspenseItemReferenceControl,
} from './fines-suspense-item-reference-control.utils';

describe('suspense item reference control', () => {
  it('retains the initial reference until submission normalises it', () => {
    const control = createSuspenseItemReferenceControl('001234');

    expect(control.value).toBe('001234');
    expect(control.valid).toBe(true);
  });

  it.each([
    ['7', '7'],
    ['001234', '1234'],
    ['100200', '100200'],
    ['9876543', '9876543'],
    ['0'.repeat(100) + '9876543', '9876543'],
  ])('accepts %s as %s after normalising leading zeros', (reference, expected) => {
    const control = createSuspenseItemReferenceControl(reference);

    normaliseSuspenseItemReferenceControl(control);

    expect(control.value).toBe(expected);
    expect(control.errors).toBeNull();
  });

  it.each(['', '0', '0000', '0'.repeat(100)])('requires a reference after normalising %s', (reference) => {
    const control = createSuspenseItemReferenceControl(reference);

    normaliseSuspenseItemReferenceControl(control);

    expect(control.value).toBe('');
    expect(control.errors).toEqual({ required: true });
  });

  it.each(['abc', '12a3', '12.3', '-1', '+1', '1e3', '12 34', ' 123', '123 ', ' ', 'a'.repeat(8)])(
    'rejects non-digit reference %s',
    (reference) => {
      const control = createSuspenseItemReferenceControl(reference);

      normaliseSuspenseItemReferenceControl(control);

      expect(control.value).toBe(reference);
      expect(control.hasError('numericalTextPattern')).toBe(true);
    },
  );

  it.each(['9'.repeat(8), '0'.repeat(20) + '9'.repeat(8)])(
    'rejects %s when more than seven digits remain after normalising',
    (reference) => {
      const control = createSuspenseItemReferenceControl(reference);

      normaliseSuspenseItemReferenceControl(control);

      expect(control.value).toBe('99999999');
      expect(control.errors).toEqual({ maxlength: { requiredLength: 7, actualLength: 8 } });
    },
  );
});
