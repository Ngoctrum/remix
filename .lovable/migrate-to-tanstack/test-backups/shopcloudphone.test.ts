import { describe, expect, it } from 'vitest';
import { parseShopCloudPhoneResponse } from '../../supabase/functions/_shared/shopcloudphone-response';

describe('ShopCloudPhone response handling', () => {
  it('does not treat an empty successful HTTP response as a connected account', () => {
    expect(parseShopCloudPhoneResponse('', true).status).toBe('error');
  });
  it('keeps valid supplier catalog data', () => {
    expect(parseShopCloudPhoneResponse('{"status":"success","categories":[{"id":1}]}', true))
      .toEqual({ status: 'success', categories: [{ id: 1 }] });
  });
  it('never exposes rejected provider response contents', () => {
    const result = parseShopCloudPhoneResponse('{"status":"error","msg":"private-password"}', true);
    expect(result.status).toBe('error');
    expect(JSON.stringify(result)).not.toContain('private-password');
  });
  it('rejects HTTP errors even when their body claims success', () => {
    expect(parseShopCloudPhoneResponse('{"status":"success"}', false).status).toBe('error');
  });
});