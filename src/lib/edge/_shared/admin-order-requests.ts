export async function adminOrderRequests(client: any, service: any, userId: string, orderIds: string[]) {
  const { data: isAdmin, error: roleError } = await client.rpc('has_role', { _user_id: userId, _role: 'admin' });
  if (roleError || isAdmin !== true) return { status: 403, body: { error: 'Chỉ quản trị viên được xem Request ID của đơn hàng.' } };
  if (!orderIds.length) return { status: 200, body: { orders: [] } };
  const { data: orders, error: orderError } = await service.from('shop_orders').select('id,stock_item_id').in('id', orderIds);
  if (orderError) return { status: 500, body: { error: 'Không tải được đơn hàng.' } };
  const stockIds = (orders ?? []).map((order: any) => order.stock_item_id).filter(Boolean);
  const { data: mappings, error: mappingError } = stockIds.length
    ? await service.from('ugphone_code_mappings').select('stock_item_id,request_id').in('stock_item_id', stockIds)
    : { data: [], error: null };
  if (mappingError) return { status: 500, body: { error: 'Không tải được Request ID.' } };
  const byStock = new Map((mappings ?? []).map((item: any) => [item.stock_item_id, item.request_id]));
  return { status: 200, body: { orders: (orders ?? []).map((order: any) => ({ order_id: order.id, request_id: byStock.get(order.stock_item_id) ?? null })) } };
}