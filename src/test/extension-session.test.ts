import { describe, expect, it, vi } from 'vitest';
import { applyLoginData, parseLoginData } from '../../extension/session.js';

describe('UGPhone one-click session', () => {
  const valid = { 'UGPHONE-ID': 'test-user', 'UGPHONE-Token': 'test-token' };
  it('parses pasted JSON, removes userFloatInfo and writes string values', () => {
    expect(parseLoginData(JSON.stringify({ ...valid, userFloatInfo: 'remove', ugPhoneLang: 'en', count: 1, account: { id: 2 } }))).toEqual({ ...valid, ugPhoneLang: 'en', count: '1', account: '{"id":2}' });
  });
  it('rejects invalid JSON or missing login fields before changing storage', () => {
    for (const value of ['MR-457-915', '{}', '[]', 'null', '{"UGPHONE-ID":"user"}']) expect(() => parseLoginData(value)).toThrow();
  });
  it('refuses to inject on any origin other than the official UGPhone origin', () => {
    localStorage.setItem('existing', 'keep');
    expect(() => applyLoginData(valid)).toThrow('Chỉ được đăng nhập');
    expect(localStorage.getItem('existing')).toBe('keep');
  });
  it('clears old storage, removes userFloatInfo and reloads UGPhone', () => {
    const storage = new Map([['old-session', 'old']]);
    const reload = vi.fn();
    vi.stubGlobal('window', {
      location: { origin: 'https://www.ugphone.com', reload },
      localStorage: { clear: () => storage.clear(), setItem: (key: string, value: string) => storage.set(key, value) },
    });
    try {
      expect(applyLoginData({ ...valid, userFloatInfo: 'remove' })).toBe(true);
      expect(Object.fromEntries(storage)).toEqual(valid);
      expect(reload).toHaveBeenCalledTimes(1);
    } finally { vi.unstubAllGlobals(); }
  });
});