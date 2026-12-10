importScripts('login-core.js');
const { ORIGINS, LOGIN_URL, parseLoginData } = self.UGLogin;

let running = false;

function waitUntilComplete(tabId) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(updated);
      chrome.tabs.onRemoved.removeListener(removed);
    };
    const finish = () => { cleanup(); resolve(); };
    const updated = (id, change) => { if (id === tabId && change.status === 'complete') finish(); };
    const removed = id => { if (id === tabId) { cleanup(); reject(new Error('Tab UGPhone đã bị đóng.')); } };
    const timer = setTimeout(() => { cleanup(); reject(new Error('UGPhone tải quá lâu. Hãy thử lại.')); }, 45000);
    chrome.tabs.onUpdated.addListener(updated);
    chrome.tabs.onRemoved.addListener(removed);
    chrome.tabs.get(tabId).then(tab => { if (tab.status === 'complete') finish(); }).catch(() => { cleanup(); reject(new Error('Không tìm thấy tab UGPhone.')); });
  });
}

// Self-contained: Chrome copies this function into the UGPhone page.
function applyInPage(data) {
  if (!['https://www.ugphone.com', 'https://ugphone.com'].includes(location.origin)) throw new Error('Chỉ đăng nhập trên trang UGPhone chính thức.');
  const previous = Object.entries(localStorage);
  try {
    localStorage.clear();
    for (const [key, value] of Object.entries(data)) localStorage.setItem(key, value);
  } catch {
    localStorage.clear();
    for (const [key, value] of previous) localStorage.setItem(key, value);
    throw new Error('Không thể ghi dữ liệu đăng nhập.');
  }
  setTimeout(() => { location.href = location.origin + '/toc-portal/#/'; location.reload(); }, 50);
  return true;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || message?.type !== 'UGPHONE_LOGIN') return false;
  if (running) { sendResponse({ ok: false, error: 'Đang đăng nhập, vui lòng chờ.' }); return false; }
  running = true;
  (async () => {
    const data = parseLoginData(String(message.text ?? ''));
    const tabs = await chrome.tabs.query({ url: ORIGINS.map(origin => `${origin}/*`) });
    const existing = tabs.find(tab => tab.active) ?? tabs[0];
    let tab = existing;
    if (!tab?.id) {
      tab = await chrome.tabs.create({ url: LOGIN_URL, active: true });
    } else {
      await chrome.tabs.update(tab.id, { active: true });
    }
    if (tab.id === undefined) throw new Error('Không thể mở tab UGPhone.');
    await chrome.windows.update(tab.windowId, { focused: true });
    await waitUntilComplete(tab.id);
    const results = await chrome.scripting.executeScript({ target: { tabId: tab.id }, world: 'MAIN', func: applyInPage, args: [data] });
    if (!results.some(result => result.result === true)) throw new Error('UGPhone chưa nhận được dữ liệu đăng nhập.');
    sendResponse({ ok: true });
  })().catch(error => sendResponse({ ok: false, error: error.message || 'Không thể đăng nhập UGPhone.' })).finally(() => { running = false; });
  return true;
});
