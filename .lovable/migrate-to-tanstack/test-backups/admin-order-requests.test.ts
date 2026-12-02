import { describe, expect, it } from 'vitest';
import { adminOrderRequests } from '../../supabase/functions/_shared/admin-order-requests';

describe('admin order request access', () => {
  it('rejects a normal user before reading any order or private mapping', async () => {
    let read = false;
    const result = await adminOrderRequests({ rpc: async () => ({ data: false }) }, { from: () => { read = true; } }, 'user-1', ['order-1']);
    expect(result.status).toBe(403);
    expect(read).toBe(false);
  });
  it('returns the admin order request ID without reading or returning supplier codes', async () => {
    const fields: string[] = [];
    const service = { from: (table: string) => ({ select: (columns: string) => {
      fields.push(columns);
      return { in: async () => ({ data: table === 'shop_orders' ? [{ id: 'order-1', stock_item_id: 'stock-1' }] : [{ stock_item_id: 'stock-1', request_id: 'request-123' }], error: null }) };
    } }) };
    const result = await adminOrderRequests({ rpc: async () => ({ data: true }) }, service, 'admin-1', ['order-1']);
    expect(result).toEqual({ status: 200, body: { orders: [{ order_id: 'order-1', request_id: 'request-123' }] } });
    expect(fields).toEqual(['id,stock_item_id', 'stock_item_id,request_id']);
  });
});