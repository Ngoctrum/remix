# UGPhone — Đăng nhập một chạm (v2)

## Cài đặt (Chrome / Edge / Cốc Cốc)
1. Tải ZIP ở trang Kích hoạt UGPhone trên website, giải nén ra một thư mục.
2. Mở `chrome://extensions` (Edge: `edge://extensions`).
3. Bật **Developer mode / Chế độ dành cho nhà phát triển** (góc phải trên).
4. Bấm **Load unpacked / Tải tiện ích đã giải nén**, chọn thư mục có tệp `manifest.json`.
5. Nên ghim tiện ích (biểu tượng mảnh ghép → ghim chữ U).

## Đăng nhập
1. Trên website nhập mã MR ở trang Kích hoạt UGPhone. Website tự gửi mã, theo dõi tiến trình và tự lấy máy ở Singapore.
2. Bấm **Sao chép mã đăng nhập**.
3. Mở `ugphone.com`: góc phải dưới có nút tròn hồng tím. Bấm vào, bấm **Dán mã** (hoặc Ctrl+V), rồi **Đăng nhập**.
   Cũng có thể bấm biểu tượng chữ U trên thanh công cụ và dán mã ở đó.

Mã đăng nhập thay phiên UGPhone hiện tại trên trình duyệt. Tiện ích không lưu mã, không gửi đi đâu, chỉ chạy trên ugphone.com.

## Tệp
`manifest.json`, `login-core.js` (đọc mã), `content.js` (nút nổi trên ugphone.com), `popup.*`, `background.js`, `icons/`.
