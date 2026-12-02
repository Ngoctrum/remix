export function parseShopCloudPhoneResponse(text: string, httpOk: boolean) {
  if (!httpOk) return { status: 'error', msg: 'ShopCloudPhone đang không khả dụng. Vui lòng thử lại sau.' };
  if (!text.trim()) return { status: 'error', msg: 'ShopCloudPhone trả dữ liệu trống. Hãy kiểm tra tài khoản kết nối.' };
  try {
    const value = JSON.parse(text);
    if (value && typeof value === 'object' && !Array.isArray(value) && typeof value.status === 'string') {
      return value.status === 'success' ? value : { status: 'error', msg: 'ShopCloudPhone từ chối yêu cầu. Hãy kiểm tra tài khoản, mật khẩu và quyền mua hàng.' };
    }
  } catch { /* Never expose provider HTML or credentials. */ }
  return { status: 'error', msg: 'ShopCloudPhone trả dữ liệu không hợp lệ. Vui lòng thử lại sau.' };
}