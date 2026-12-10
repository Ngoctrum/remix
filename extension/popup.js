const form = document.getElementById('login-form');
const input = document.getElementById('login-data');
const button = document.getElementById('login');
const status = document.getElementById('status');
const say = (text, error = false) => { status.textContent = text; status.dataset.error = String(error); };

document.getElementById('paste').addEventListener('click', async () => {
  try {
    input.value = await navigator.clipboard.readText();
    say(input.value.trim() ? 'Đã dán mã. Bấm Đăng nhập.' : 'Bộ nhớ tạm đang trống.', !input.value.trim());
  } catch { say('Không đọc được bộ nhớ tạm. Bấm vào ô rồi nhấn Ctrl+V.', true); input.focus(); }
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    self.UGLogin.parseLoginData(input.value);
    button.disabled = true;
    say('Đang mở UGPhone và đăng nhập…');
    const response = await chrome.runtime.sendMessage({ type: 'UGPHONE_LOGIN', text: input.value });
    if (!response?.ok) throw new Error(response?.error || 'Không thể đăng nhập. Hãy thử lại.');
    input.value = '';
    say('Thành công! UGPhone đang tải lại.');
  } catch (error) {
    say(error.message || 'Không thể đăng nhập. Hãy thử lại.', true);
  } finally {
    button.disabled = false;
  }
});
