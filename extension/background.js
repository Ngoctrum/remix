import { LOGIN_URL, UGPHONE_ORIGIN, parseLoginData, applyLoginData } from './session.js';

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

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || sender.url !== chrome.runtime.getURL('popup.html') || message?.type !== 'UGPHONE_LOGIN') return false;
  if (running) { sendResponse({ ok: false, error: 'Một phiên đăng nhập đang được xử lý.' }); return false; }
  running = true;
  (async () => {
    const data = parseLoginData(JSON.stringify(message.data));
    const tabs = await chrome.tabs.query({ url: `${UGPHONE_ORIGIN}/*` });
    const existing = tabs.find(tab => tab.active) ?? tabs[0];
    const tab = existing?.id !== undefined
      ? await chrome.tabs.update(existing.id, { url: LOGIN_URL, active: true })
      : await chrome.tabs.create({ url: LOGIN_URL, active: true });
    if (tab.id === undefined) throw new Error('Không thể mở tab UGPhone.');
    await chrome.windows.update(tab.windowId, { focused: true });
    await waitUntilComplete(tab.id);
    const current = await chrome.tabs.get(tab.id);
    if (!current.url || new URL(current.url).origin !== UGPHONE_ORIGIN) throw new Error('Tab đã chuyển khỏi UGPhone.');
    const results = await chrome.scripting.executeScript({ target: { tabId: tab.id }, world: 'MAIN', func: applyLoginData, args: [data] });
    if (!results.some(result => result.result === true)) throw new Error('UGPhone chưa nhận được dữ liệu đăng nhập.');
    sendResponse({ ok: true });
  })().catch(error => sendResponse({ ok: false, error: error.message || 'Không thể mở phiên đăng nhập UGPhone.' })).finally(() => { running = false; });
  return true;
});