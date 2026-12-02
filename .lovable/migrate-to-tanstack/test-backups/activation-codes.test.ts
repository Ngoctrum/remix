import { describe, expect, it } from 'vitest';
import { isPublicCode, ownsSoldCode, redactSupplierCode } from '../../supabase/functions/_shared/activation-code';
import { classifyTrial, splitTrialRecords } from '../lib/trial-check';

describe('private activation codes', () => {
  it('accepts exactly two three-digit groups after MR', () => {
    expect(isPublicCode('MR-123-456')).toBe(true);
    for (const code of ['MR-12-456', 'MR-123-4567', 'UG-SUPPLIER']) expect(isPublicCode(code)).toBe(false);
  });
  it('allows only the owner of sold stock to resolve a code', () => {
    expect(ownsSoldCode({ sold_to: 'buyer', status: 'sold' }, 'buyer')).toBe(true);
    expect(ownsSoldCode({ sold_to: 'buyer', status: 'sold' }, 'other')).toBe(false);
    expect(ownsSoldCode({ sold_to: 'buyer', status: 'available' }, 'buyer')).toBe(false);
    expect(ownsSoldCode(null, 'buyer')).toBe(false);
  });
  it('never returns the real supplier code in nested activation results', () => {
    const supplier = 'UGFFKL97EYHTUEDIQZXQSLG7T4YY3H78X73APJL7BWH0FYLUEJ';
    const output = redactSupplierCode({ data: { code: supplier, messages: [`Code ${supplier}`] } }, supplier, 'MR-123-456');
    expect(JSON.stringify(output)).not.toContain(supplier);
    expect(output).toEqual({ data: { code: 'MR-123-456', messages: ['Code MR-123-456'] } });
  });
});

describe('key-free local trial classification', () => {
  const now = 1800000000000;
  it('matches the provider live window and rejects future or missing timestamps', () => {
    expect(classifyTrial(JSON.stringify({ creationTimeMs: now - 50 * 60 * 1000 }), now).status).toBe('live');
    expect(classifyTrial(JSON.stringify({ creationTimeMs: now - 50 * 60 * 1000 - 1 }), now).status).toBe('die');
    expect(classifyTrial(JSON.stringify({ creationTimeMs: now + 5 * 60 * 1000 + 1 }), now).status).toBe('die');
    expect(classifyTrial('{}', now).status).toBe('die');
  });
  it('reads nested localStorage, arrays, and adjacent records without a service call', () => {
    expect(classifyTrial(JSON.stringify({ account: JSON.stringify({ creationTimeMs: now }) }), now).status).toBe('live');
    expect(splitTrialRecords('[{"creationTimeMs":1},{"creationTimeMs":2}]')).toHaveLength(2);
    expect(splitTrialRecords('{"creationTimeMs":1}\n{"creationTimeMs":2}')).toHaveLength(2);
  });
});