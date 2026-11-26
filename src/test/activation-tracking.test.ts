import { describe, expect, it } from 'vitest';
import { activationState, nextActivationState, sanitizeActivationDescription, gatewayFailure } from '../../supabase/functions/_shared/activation-tracking';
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
    await consumeSupportStream(new Response('event: error\ndata: {"message":"AI bị chặn"}\n\n'), event => { if (event.type === 'error') events.push(event.message); });
    expect(events).toEqual(['AI bị chặn']);
  });
});