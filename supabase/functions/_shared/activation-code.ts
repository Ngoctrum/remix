export const isPublicCode = (code: string) => /^MR-\d{3}-\d{3}$/.test(code);

export function redactSupplierCode(value: unknown, supplier: string, alias: string): unknown {
  if (typeof value === 'string') return supplier ? value.split(supplier).join(alias) : value;
  if (Array.isArray(value)) return value.map(item => redactSupplierCode(item, supplier, alias));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, redactSupplierCode(item, supplier, alias)]));
  return value;
}

export function ownsSoldCode(stock: { sold_to: string | null; status: string } | null, userId: string) {
  return stock?.status === 'sold' && stock.sold_to === userId;
}