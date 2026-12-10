// Floating login button on ugphone.com: click it, paste the code copied on the website, and you are signed in.
(function () {
  if (window.top !== window || document.getElementById('ugl-root')) return;
  const { parseLoginData, writeSession } = self.UGLogin;

  const host = document.createElement('div');
  host.id = 'ugl-root';
  host.style.cssText = 'all: initial; position: fixed; right: 20px; bottom: 20px; z-index: 2147483647;';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      * { box-sizing: border-box; font-family: 'Segoe UI', system-ui, sans-serif; letter-spacing: 0; }
      .fab { width: 56px; height: 56px; border-radius: 50%; border: 0; cursor: pointer; display: grid; place-items: center;
        background: linear-gradient(135deg, #ff7eb6, #8b5cf6); color: #fff; box-shadow: 0 10px 30px rgba(139,92,246,.45);
        transition: transform .2s ease, box-shadow .2s ease; }
      .fab:hover { transform: translateY(-2px) scale(1.04); box-shadow: 0 14px 34px rgba(139,92,246,.55); }
      .fab:focus-visible, button:focus-visible, textarea:focus-visible { outline: 3px solid #f4d779; outline-offset: 3px; }
      .fab svg { width: 26px; height: 26px; }
      .panel { position: absolute; right: 0; bottom: 70px; width: min(360px, calc(100vw - 40px)); border-radius: 18px; overflow: hidden;
        background: #14111c; color: #f4f0ff; border: 1px solid #3a2f52; box-shadow: 0 24px 60px rgba(0,0,0,.5);
        transform-origin: bottom right; animation: pop .18s ease-out; }
      .panel[hidden] { display: none; }
      @keyframes pop { from { opacity: 0; transform: scale(.94) translateY(8px); } to { opacity: 1; transform: none; } }
      header { display: flex; align-items: center; gap: 10px; padding: 14px 16px; background: linear-gradient(135deg, rgba(255,126,182,.18), rgba(139,92,246,.18)); border-bottom: 1px solid #3a2f52; }
      header .mark { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; font-weight: 800; background: linear-gradient(135deg, #ff7eb6, #8b5cf6); color: #fff; }
      header h2 { margin: 0; font-size: 15px; line-height: 1.2; } header p { margin: 2px 0 0; font-size: 12px; color: #b9aed3; }
      header .close { margin-left: auto; width: 30px; height: 30px; border-radius: 8px; border: 0; background: transparent; color: #b9aed3; cursor: pointer; font-size: 18px; }
      header .close:hover { background: rgba(255,255,255,.08); color: #fff; }
      main { padding: 14px 16px 16px; }
      ol { margin: 0 0 12px; padding-left: 18px; font-size: 12px; color: #b9aed3; line-height: 1.6; }
      textarea { width: 100%; min-height: 120px; max-height: 220px; resize: vertical; padding: 10px 12px; border-radius: 10px; border: 1px solid #3a2f52;
        background: #1d1828; color: #f4f0ff; font: 12px/1.5 ui-monospace, monospace; overflow-wrap: anywhere; }
      .row { display: grid; grid-template-columns: 1fr 1.4fr; gap: 8px; margin-top: 10px; }
      button.btn { min-height: 42px; border-radius: 10px; border: 0; cursor: pointer; font-weight: 600; font-size: 13px; }
      .ghost { background: #241e33; color: #f4f0ff; border: 1px solid #3a2f52 !important; }
      .ghost:hover { background: #2d2640; }
      .primary { background: linear-gradient(135deg, #ff7eb6, #8b5cf6); color: #fff; }
      .primary:disabled { opacity: .6; cursor: wait; }
      .status { min-height: 18px; margin: 10px 0 0; font-size: 12px; color: #7ee2b8; overflow-wrap: anywhere; }
      .status.error { color: #ff9fa5; }
      footer { padding: 10px 16px; border-top: 1px solid #3a2f52; font-size: 11px; color: #8d82a8; }
    </style>
    <div class="panel" role="dialog" aria-modal="false" aria-labelledby="ugl-title" hidden>
      <header><span class="mark" aria-hidden="true">U</span><div><h2 id="ugl-title">Đăng nhập UGPhone</h2><p>Dán mã, vào máy ngay</p></div><button class="close" type="button" aria-label="Đóng">✕</button></header>
      <main>
        <ol><li>Trên website, bấm <b>Sao chép mã đăng nhập</b>.</li><li>Dán vào ô dưới rồi bấm <b>Đăng nhập</b>.</li></ol>
        <textarea aria-label="Mã đăng nhập UGPhone" placeholder="Dán mã đăng nhập ở đây" spellcheck="false" autocomplete="off"></textarea>
        <div class="row"><button class="btn ghost paste" type="button">Dán mã</button><button class="btn primary login" type="button">Đăng nhập</button></div>
        <p class="status" role="status" aria-live="polite"></p>
      </main>
      <footer>Phiên UGPhone hiện tại trên trình duyệt này sẽ được thay. Mã không được lưu lại.</footer>
    </div>
    <button class="fab" type="button" aria-label="Mở đăng nhập UGPhone" title="Đăng nhập UGPhone bằng mã">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/></svg>
    </button>`;

  const panel = shadow.querySelector('.panel');
  const fab = shadow.querySelector('.fab');
  const input = shadow.querySelector('textarea');
  const status = shadow.querySelector('.status');
  const loginButton = shadow.querySelector('.login');
  const say = (text, error = false) => { status.textContent = text; status.classList.toggle('error', error); };
  const toggle = open => { panel.hidden = !open; fab.setAttribute('aria-expanded', String(open)); if (open) input.focus(); };

  fab.addEventListener('click', () => toggle(panel.hidden));
  shadow.querySelector('.close').addEventListener('click', () => toggle(false));
  shadow.addEventListener('keydown', event => { if (event.key === 'Escape') toggle(false); });

  shadow.querySelector('.paste').addEventListener('click', async () => {
    try {
      input.value = await navigator.clipboard.readText();
      say(input.value.trim() ? 'Đã dán mã. Bấm Đăng nhập.' : 'Bộ nhớ tạm đang trống.', !input.value.trim());
    } catch {
      say('Trình duyệt chặn đọc bộ nhớ tạm. Bấm vào ô rồi nhấn Ctrl+V.', true);
      input.focus();
    }
  });

  loginButton.addEventListener('click', () => {
    try {
      const data = parseLoginData(input.value);
      loginButton.disabled = true;
      say('Đang đăng nhập...');
      writeSession(window.localStorage, data);
      input.value = '';
      say('Thành công! Đang vào UGPhone...');
      setTimeout(() => { location.href = location.origin + '/toc-portal/#/'; location.reload(); }, 400);
    } catch (error) {
      loginButton.disabled = false;
      say(error.message || 'Không thể đăng nhập. Hãy thử lại.', true);
    }
  });

  (document.body || document.documentElement).appendChild(host);
})();
