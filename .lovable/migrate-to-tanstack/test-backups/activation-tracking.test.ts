import { describe, expect, it } from 'vitest';
import { activationState, nextActivationState, deviceSucceeded, sanitizeActivationDescription, gatewayFailure, saveActivation } from '../../supabase/functions/_shared/activation-tracking';
import { consumeSupportStream } from '../lib/activation-support';

describe('activation tracking', () => {
  it('recognizes processing and completed supplier results', () => {
    expect(activationState({ data: { status: 'processing' } })).toBe('running');
    expect(activationState({ data: { status: 'waiting' } })).toBe('waiting');
    expect(activationState({ data: { local_storage: '{}' } })).toBe('completed');
    expect(activationState({ data: { status: 'failed' } })).toBe('failed');
  });
  it('does not downgrade an already completed activation', () => {
    expect(nextActivationState('completed', 'failed')).toBe('completed');
    expect(nextActivationState('waiting', 'running')).toBe('running');
  });
  it('recognizes the real submit response request_status instead of the success envelope', () => {
    expect(activationState({ status: 'success', request_id: 'request-1', request_status: 'waiting' })).toBe('waiting');
  });
  it('accepts explicit device success and rejects explicit failure', () => {
    expect(deviceSucceeded({ success: true, message: 'Device created' })).toBe(true);
    expect(deviceSucceeded({ success: false, code: 0 })).toBe(false);
    expect(deviceSucceeded({ status: 'success', error: 'Rejected' })).toBe(false);
    expect(deviceSucceeded({ message: 'Not successful' })).toBe(false);
  });
  it('stores owner-linked tracking without changing purchase settlement', async () => {
    const writes: { table: string; row: any }[] = [];
    const admin = { from: (table: string) => {
      const query = { select: () => query, eq: () => query, order: () => query, limit: () => query,
        maybeSingle: async () => ({ data: table === 'shop_orders' ? { id: 'order-1' } : { status: 'completed', device_status: null, server: null }, error: null }),
        upsert: async (row: any) => { writes.push({ table, row }); return { error: null }; },
      };
      return query;
    } };
    const result = await saveActivation(admin, { userId: 'buyer-1', stockId: 'stock-1', publicCode: 'MR-123-456', action: 'buy', server: 'Japan', value: { status: 'error', error: 'failed' } });
    expect(result).toEqual({ status: 'completed', device_status: 'failed' });
    expect(writes).toHaveLength(1);
    expect(writes[0].table).toBe('ugphone_activations');
    expect(writes[0].row.user_id).toBe('buyer-1');
    expect(writes[0].row.order_id).toBe('order-1');
    expect(writes[0].row.public_code).toBe('MR-123-456');
  });
  it('preserves a ready device after a later rejected attempt', async () => {
    let saved: any;
    const admin = { from: (table: string) => {
      const query = { select: () => query, eq: () => query, order: () => query, limit: () => query,
        maybeSingle: async () => ({ data: table === 'shop_orders' ? { id: 'order-1' } : { status: 'completed', device_status: 'ready', server: 'Singapore' }, error: null }),
        upsert: async (row: any) => { saved = row; return { error: null }; },
      };
      return query;
    } };
    const result = await saveActivation(admin, { userId: 'buyer-1', stockId: 'stock-1', publicCode: 'MR-123-456', action: 'status', value: { error: 'Temporary provider failure' } });
    expect(result).toEqual({ status: 'completed', device_status: 'ready' });
    expect(saved.server).toBe('Singapore');
    expect(saved.last_error).toBeNull();
  });
  it('removes supplier codes, account details, and public aliases before AI analysis', () => {
    const description = 'MR-123-456 UGFFKL97EYHTUEDIQZXQSLG7T4YY3H78X73APJL7BWH0FYLUEJ test@example.com password=private-test-value';
    const output = sanitizeActivationDescription(description);
    expect(output).not.toContain('MR-123-456');
    expect(output).not.toContain('UGFFKL97EYHTUEDIQZXQSLG7T4YY3H78X73APJL7BWH0FYLUEJ');
    expect(output).not.toContain('test@example.com');
    expect(output).not.toContain('private-test-value');
  });
  it('preserves a terminal gateway denial and its safe explanation', () => {
    expect(gatewayFailure({ statusCode: 403, responseBody: JSON.stringify({ message: 'Provider access is disabled' }) })).toEqual({ status: 403, message: 'Provider access is disabled' });
    expect(gatewayFailure({ statusCode: 402, responseBody: JSON.stringify({ message: 'Insufficient credits' }) }).status).toBe(402);
  });
});

describe('AI assistance streaming', () => {
  it('reconstructs streamed text split across chunks', async () => {
    const encoder = new TextEncoder();
    const response = new Response(new ReadableStream({ start(controller) {
      for (const chunk of ['event: text\ndata: {"te', 'xt":"Kiểm tra"}\n\nevent: text\ndata: {"text":" trạng thái"}\n\n', 'event: done\ndata: {}\n\n']) controller.enqueue(encoder.encode(chunk));
      controller.close();
    } }));
    let text = '', done = false;
    await consumeSupportStream(response, event => { if (event.type === 'text') text += event.text; if (event.type === 'done') done = true; });
    expect(text).toBe('Kiểm tra trạng thái');
    expect(done).toBe(true);
  });
  it('surfaces a terminal streamed failure instead of a fake answer', async () => {
    const events: string[] = [];
    await consumeSupportStream(new Response('event: error\ndata: {"message":"AI bị chặn"}\n\nevent: text\ndata: {"text":"Không được hiển thị"}\n\n'), event => { if (event.type === 'error') events.push(event.message); if (event.type === 'text') events.push(event.text); });
    expect(events).toEqual(['AI bị chặn']);
  });
});