# UGPhone — Đăng nhập một chạm

## Cài đặt
1. Tải ZIP từ trang Kích hoạt UGPhone trên website và giải nén.
2. Mở `chrome://extensions` (Edge: `edge://extensions`).
3. Bật **Developer mode / Chế độ dành cho nhà phát triển**.
4. Chọn **Load unpacked / Tải tiện ích đã giải nén** và chọn thư mục chứa `manifest.json`.

## Đăng nhập
1. Kích hoạt mã MR trên website, chọn server và lấy máy thành công.
2. Bấm **Sao chép mã đăng nhập**. Đơn đã lấy máy có thể tra cứu lại để sao chép.
3. Mở tiện ích, dán toàn bộ JSON, xác nhận thay phiên hiện tại và bấm **Đăng nhập UGPhone**.

Mã MR dùng để kích hoạt, không phải dữ liệu đăng nhập. JSON đăng nhập là thông tin nhạy cảm: không chia sẻ với người khác. Tiện ích chỉ thao tác trên `https://www.ugphone.com`, không lưu JSON, không gửi dữ liệu đến bên thứ ba. Tiến trình chạy trong service worker để không bị mất khi popup đóng lúc chuyển tab. Việc nạp phiên thay toàn bộ localStorage của UGPhone, không thay dữ liệu website khác. UGPhone vẫn có thể từ chối phiên đã hết hạn; hãy tra cứu lại hoặc liên hệ hỗ trợ.

## Cấu trúc
`manifest.json`, `popup.html`, `popup.css`, `popup.js`, `background.js`, `session.js`.

## Kết nối website / API
Bản rút gọn này không cần API mới, không đăng nhập tài khoản website trong tiện ích và không có `API_BASE`. Website tiếp tục xác thực người dùng, kiểm tra quyền sở hữu mã MR và lấy kết quả qua chức năng `ugphone` hiện có (action `lookup`). Sau khi máy sẵn sàng, website cung cấp nút sao chép dữ liệu đăng nhập của chính người mua. Tiện ích chỉ nhận dữ liệu do người dùng dán, không chứa mã nhà cung cấp, tài khoản dịch vụ hay khóa API.

Dạng dữ liệu để dán (giá trị bên dưới chỉ minh họa, không phải phiên thật):
```json
{
  "UGPHONE-ID": "example-user-id",
  "UGPHONE-Token": "example-session-token",
  "UGPHONE-MQTT": "example-mqtt-data",
  "UGPHONE-PUBLICKEY": "example-public-key",
  "ugPhoneLang": "en"
}
```

Không triển khai ba endpoint đăng nhập/dashboard/get-session trong bản này vì yêu cầu cuối chỉ cần dán mã để đăng nhập một chạm. Phân phối một chạm qua Chrome Web Store cần tự xuất bản tiện ích; ZIP này cài bằng Load unpacked.