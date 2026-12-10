// Shared by the popup, the background worker and the button shown on ugphone.com.
(function (root) {
  const ORIGINS = ['https://www.ugphone.com', 'https://ugphone.com'];
  const LOGIN_URL = 'https://www.ugphone.com/toc-portal/#/login';

  /** Accepts the code copied on the website: a JSON object, the same JSON wrapped in quotes, or { local_storage: ... }. */
  function parseLoginData(input) {
    if (typeof input !== 'string') throw new Error('Mã đăng nhập không hợp lệ.');
    let text = input.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    if (!text) throw new Error('Bạn chưa dán mã đăng nhập.');
    if (text.length > 1024 * 1024) throw new Error('Mã đăng nhập quá lớn.');
    let data;
    try { data = JSON.parse(text); } catch { throw new Error('Mã đăng nhập không đúng. Hãy bấm "Sao chép mã đăng nhập" trên website rồi dán lại.'); }
    for (let i = 0; i < 3; i++) {
      if (typeof data === 'string') { try { data = JSON.parse(data); continue; } catch { break; } }
      if (data && typeof data === 'object' && !Array.isArray(data) && data.local_storage) { data = data.local_storage; continue; }
      break;
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Mã đăng nhập không đúng định dạng.');
    if (!data['UGPHONE-Token'] || !data['UGPHONE-ID']) throw new Error('Mã thiếu thông tin đăng nhập UGPhone. Hãy sao chép lại trên website.');
    const entries = Object.entries(data).filter(([key, value]) => key && key !== 'userFloatInfo' && value !== null && value !== undefined);
    return Object.fromEntries(entries.map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)]));
  }

  /** Replaces UGPhone's saved session with the pasted one. Runs on the UGPhone page itself. */
  function writeSession(storage, data) {
    const previous = Object.entries(storage);
    try {
      storage.clear();
      for (const [key, value] of Object.entries(data)) storage.setItem(key, value);
    } catch {
      storage.clear();
      for (const [key, value] of previous) storage.setItem(key, value);
      throw new Error('Không thể ghi dữ liệu đăng nhập.');
    }
  }

  root.UGLogin = { ORIGINS, LOGIN_URL, parseLoginData, writeSession };
})(typeof self !== 'undefined' ? self : globalThis);
