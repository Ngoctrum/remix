import { describe, expect, it } from 'vitest';
import { cookieHeader, isShareUrl, providerCode, rentErrorMessage, shareUrl } from '../../supabase/functions/_shared/xcloud';
import { timeLeft } from '@/lib/xcloud';

describe('xcloud helpers', () => {
  it('builds the customer control link from a share token', () => {
    expect(shareUrl('abc123XYZ')).toBe('https://app.xcloudphone.net/share/abc123XYZ');
  });
  it('accepts only XCloudPhone share links pasted by admins', () => {
    expect(isShareUrl('https://app.xcloudphone.net/share/abc123XYZ')).toBe(true);
    expect(isShareUrl('https://evil.example/share/abc123XYZ')).toBe(false);
    expect(isShareUrl('javascript:alert(1)')).toBe(false);
  });
  it('replays only cookie name=value pairs from the login session', () => {
    expect(cookieHeader(['a=1; Path=/; HttpOnly', 'b=2; Secure', 'bad'])).toBe('a=1; b=2');
  });
  it('reads provider business codes and explains promotional-hour shortages', () => {
    expect(providerCode({ statusCode: 409, code: 'INSUFFICIENT_FREE_HOURS' })).toBe('INSUFFICIENT_FREE_HOURS');
    expect(providerCode({ message: 'SESSION_REQUIRED' })).toBe('SESSION_REQUIRED');
    expect(rentErrorMessage('INSUFFICIENT_FREE_HOURS')).toContain('hết giờ');
    expect(rentErrorMessage('UNKNOWN')).toBe('Không thuê được máy lúc này.');
  });
  it('shows remaining rental time', () => {
    const now = Date.parse('2026-01-01T00:00:00Z');
    expect(timeLeft('2026-01-01T02:30:00Z', now)).toBe('2 giờ 30 phút');
    expect(timeLeft('2025-12-31T23:00:00Z', now)).toBe('Đã hết hạn');
  });
});
