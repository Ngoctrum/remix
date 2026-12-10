import { describe, expect, it } from 'vitest';
import { sandboxEnabled, sandboxUgphone, SANDBOX_LOGIN } from '@/lib/edge/_shared/sandbox';

const service = (pref: unknown, staff: boolean) => ({
  from: () => ({ select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: pref === undefined ? null : { value: pref } }) }) }) }) }),
  rpc: async () => ({ data: staff }),
});

describe('Test mode is only for staff who turned it on', () => {
  it('is on for a staff member with the switch on', async () => {
    expect(await sandboxEnabled(service(true, true), 'u')).toBe(true);
  });
  it('stays off for a customer even if the switch value was written', async () => {
    expect(await sandboxEnabled(service(true, false), 'u')).toBe(false);
  });
  it('stays off for staff who did not turn it on', async () => {
    expect(await sandboxEnabled(service(undefined, true), 'u')).toBe(false);
    expect(await sandboxEnabled(service(false, true), 'u')).toBe(false);
  });
});

describe('Simulated UGPhone activation runs every step without the supplier', () => {
  it('goes from not sent → queued → processing → login data → device ready', () => {
    const start = 1_000_000;
    expect(sandboxUgphone('lookup', 'MR-123-456', undefined, undefined, start)).toMatchObject({ data: { status: 'unused' } });
    const sent = sandboxUgphone('redeem', 'MR-123-456', undefined, undefined, start) as any;
    expect(sent.data.status).toBe('waiting');
    const id = sent.data.request_id as string;
    expect((sandboxUgphone('status', 'MR-123-456', id, undefined, start + 1000) as any).data.status).toBe('running');
    const done = sandboxUgphone('status', 'MR-123-456', id, undefined, start + 7000) as any;
    expect(done.data.local_storage).toEqual(SANDBOX_LOGIN);
    expect(sandboxUgphone('buy', 'MR-123-456', undefined, 'Singapore')).toMatchObject({ success: true, tracking: { device_status: 'ready' } });
  });
  it('refuses a made-up request id and a missing server', () => {
    expect(sandboxUgphone('status', 'MR-123-456', 'abc', undefined)).toHaveProperty('error');
    expect(sandboxUgphone('buy', 'MR-123-456', undefined, undefined)).toHaveProperty('error');
  });
});
