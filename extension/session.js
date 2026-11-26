export const UGPHONE_ORIGIN = 'https://www.ugphone.com';
export const LOGIN_URL = `${UGPHONE_ORIGIN}/toc-portal/#/login`;

export function parseLoginData(input) {
  if (typeof input !== 'string' || input.length > 1024 * 1024) throw new Error('Mã đăng nhập không hợp lệ hoặc quá lớn.');
  let data;
  try { data = JSON.parse(input); } catch { throw new Error('Mã đăng nhập phải là JSON được sao chép từ website.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Mã đăng nhập phải là một đối tượng JSON.');
  if (!data['UGPHONE-Token'] || !data['UGPHONE-ID']) throw new Error('Thiếu thông tin đăng nhập UGPhone. Hãy sao chép lại trên website.');
  const entries = Object.entries(data).filter(([key]) => key !== 'userFloatInfo');
  if (!entries.length || entries.some(([key, value]) => !key || value === null || value === undefined)) throw new Error('Dữ liệu đăng nhập không hợp lệ.');
  return Object.fromEntries(entries.map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)]));
}

// Self-contained: Chrome serializes this function into the target page.
export function applyLoginData(data) {
  if (window.location.origin !== 'https://www.ugphone.com') throw new Error('Chỉ được đăng nhập trên trang UGPhone chính thức.');
  if (!data || typeof data !== 'object' || Array.isArray(data) || !data['UGPHONE-Token'] || !data['UGPHONE-ID']) throw new Error('Dữ liệu đăng nhập không hợp lệ.');
  const entries = Object.entries(data).filter(([key]) => key !== 'userFloatInfo');
  if (entries.some(([, value]) => typeof value !== 'string')) throw new Error('Dữ liệu đăng nhập chưa được chuẩn hóa.');
  const previous = Object.entries(window.localStorage);
  try {
    window.localStorage.clear();
    for (const [key, value] of entries) window.localStorage.setItem(key, value);
  } catch {
    window.localStorage.clear();
    for (const [key, value] of previous) window.localStorage.setItem(key, value);
    throw new Error('Không thể ghi dữ liệu đăng nhập.');
  }
  window.location.reload();
  return true;
}