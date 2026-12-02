import { describe, it, expect } from 'vitest';
import { avgMinutes } from '@/lib/support';
import { topupState } from '@/components/TopupReceipt';

describe('support stats', () => {
  it('averages minutes only over tickets that have the field', () => {
    const base = '2026-01-01T00:00:00Z';
    expect(avgMinutes([
      { created_at: base, first_response_at: '2026-01-01T00:10:00Z', resolved_at: null },
      { created_at: base, first_response_at: '2026-01-01T00:30:00Z', resolved_at: null },
      { created_at: base, first_response_at: null, resolved_at: null },
    ], 'first_response_at')).toBe(20);
    expect(avgMinutes([], 'resolved_at')).toBeNull();
  });
});

describe('receipt state', () => {
  const t = { id: '1', code: 'NAPX', amount_vnd: 10000, coins: 100, created_at: '', payos_order_code: 1 };
  it('marks pending top-ups past their deadline as expired', () => {
    expect(topupState({ ...t, status: 'pending', expires_at: '2000-01-01T00:00:00Z' }).label).toBe('Đã hết hạn');
    expect(topupState({ ...t, status: 'pending', expires_at: '2999-01-01T00:00:00Z' }).label).toBe('Chờ thanh toán');
    expect(topupState({ ...t, status: 'paid', expires_at: '2000-01-01T00:00:00Z' }).label).toBe('Đã thanh toán');
  });
});
