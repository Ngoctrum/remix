import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  upsert: vi.fn(),
  execute: vi.fn(),
  getUser: vi.fn(),
  read: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: mocks.getUser },
    from: () => ({
      select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: mocks.read }) }) }),
      upsert: mocks.upsert,
    }),
  },
}));

import { useUserPreference } from '@/hooks/use-user-preference';

describe('Owner-scoped preference persistence', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'test-owner' } } });
    mocks.read.mockResolvedValue({ data: { value: 'lookup' } });
    // Database builders are lazy: constructing one is not a database write.
    mocks.upsert.mockImplementation(() => ({
      then: (resolve: (value: { error: null }) => unknown) => {
        mocks.execute();
        return Promise.resolve(resolve({ error: null }));
      },
    }));
  });

  it('executes the delayed write for the signed-in owner and selected UGPhone view', async () => {
    const { result, unmount } = renderHook(() => useUserPreference<string>('ugphone_view', 'activate'));
    await waitFor(() => expect(result.current[2]).toBe(true));
    expect(result.current[0]).toBe('lookup');

    act(() => result.current[1]('history'));
    await waitFor(() => expect(mocks.execute).toHaveBeenCalledTimes(1));
    expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({
      user_id: 'test-owner', key: 'ugphone_view', value: 'history',
    }));
    unmount();
  });
});