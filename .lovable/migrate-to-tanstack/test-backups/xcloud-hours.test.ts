import { describe, it, expect } from 'vitest';
import { freeHoursError } from '../../supabase/functions/_shared/xcloud';

describe('freeHoursError', () => {
  it('rejects 34h when only 33h remain', () => expect(freeHoursError(33, 34)).toMatch(/33 giờ/));
  it('allows exactly the remaining hours', () => expect(freeHoursError(33, 33)).toBeNull());
  it('rejects when nothing remains', () => expect(freeHoursError(0, 1)).not.toBeNull());
});
