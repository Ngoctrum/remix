import { describe, expect, it } from 'vitest';
import { activationState, deviceSucceeded, nextActivationState } from '@/lib/edge/_shared/activation-tracking';

describe('Activation progress', () => {
  it('treats returned login data as completed', () => {
    expect(activationState({ data: { status: 'running', local_storage: { a: 1 } } })).toBe('completed');
  });
  it('maps the provider "processing" state to running', () => {
    expect(activationState({ data: { request_status: 'processing' } })).toBe('running');
  });
  it('never moves a completed activation back', () => {
    expect(nextActivationState('completed', 'failed')).toBe('completed');
    expect(nextActivationState('waiting', 'running')).toBe('running');
  });
  it('counts a device as ready only on an explicit success', () => {
    expect(deviceSucceeded({ success: true })).toBe(true);
    expect(deviceSucceeded({ success: false, code: 0 })).toBe(false);
    expect(deviceSucceeded({ error: 'x', success: true })).toBe(false);
    expect(deviceSucceeded({})).toBe(false);
  });
});
