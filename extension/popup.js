import { parseLoginData } from './session.js';

const form = document.getElementById('login-form');
const input = document.getElementById('login-data');
const button = document.getElementById('login');
const status = document.getElementById('status');

form.addEventListener('submit', async event => {
  event.preventDefault();
  status.dataset.error = 'false';
  try {
    const data = parseLoginData(input.value.trim());
    button.disabled = true;
    status.textContent = 'Đang nạp dữ liệu UGPhone…';
    const response = await chrome.runtime.sendMessage({ type: 'UGPHONE_LOGIN', data });
    if (!response?.ok) throw new Error(response?.error || 'Không thể đăng nhập. Hãy thử lại.');
    input.value = '';
    status.textContent = 'Đã nạp phiên đăng nhập vào UGPhone.';
  } catch (error) {
    status.dataset.error = 'true';
    status.textContent = error.message || 'Không thể đăng nhập. Hãy thử lại.';
  } finally { button.disabled = false; }
});