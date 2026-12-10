import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

type Core = { parseLoginData: (text: string) => Record<string, string>; writeSession: (s: Storage, d: Record<string, string>) => void };
let core: Core;
beforeAll(() => {
  const root: Record<string, unknown> = {};
  new Function('self', readFileSync('extension/login-core.js', 'utf8'))(root);
  core = root['UGLogin'] as Core;
});

const session = { 'UGPHONE-ID': 'id', 'UGPHONE-Token': 'token', userInfo: { a: 1 } };

describe('Extension accepts the login code copied on the website', () => {
  it('reads plain, quoted and wrapped copies the same way', () => {
    const expected = { 'UGPHONE-ID': 'id', 'UGPHONE-Token': 'token', userInfo: '{"a":1}' };
    expect(core.parseLoginData(JSON.stringify(session, null, 2))).toEqual(expected);
    expect(core.parseLoginData(JSON.stringify(JSON.stringify(session)))).toEqual(expected);
    expect(core.parseLoginData(JSON.stringify({ local_storage: session }))).toEqual(expected);
    expect(core.parseLoginData('```json\n' + JSON.stringify(session) + '\n```')).toEqual(expected);
  });
  it('rejects an MR activation code and data without a token', () => {
    expect(() => core.parseLoginData('MR-123-456')).toThrow();
    expect(() => core.parseLoginData('{"UGPHONE-ID":"id"}')).toThrow();
    expect(() => core.parseLoginData('   ')).toThrow();
  });
  it('replaces the saved UGPhone session', () => {
    localStorage.setItem('old', '1');
    core.writeSession(localStorage, { 'UGPHONE-ID': 'id', 'UGPHONE-Token': 't' });
    expect(localStorage.getItem('old')).toBeNull();
    expect(localStorage.getItem('UGPHONE-Token')).toBe('t');
  });
});
