import { describe, expect, it } from 'vitest';
import { isFinesFpuPublishingFailure } from './fines-fpu-publishing-failure.utils';

describe('isFinesFpuPublishingFailure', () => {
  it.each(['Publishing Failed', 'PUBLISHING_FAILED'])('recognises the recorded failure status %s', (status) => {
    expect(isFinesFpuPublishingFailure(status)).toBe(true);
  });

  it.each(['Publishing Failure Resolved', 'PUBLISHING_FAILURE_RESOLVED', 'Published', null, undefined])(
    'excludes %s from open publishing failures',
    (status) => {
      expect(isFinesFpuPublishingFailure(status)).toBe(false);
    },
  );
});
