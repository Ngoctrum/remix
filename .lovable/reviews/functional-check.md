# Kiểm tra chức năng MoRa — 09/12/2026

## Phạm vi và kết quả

- Kiểm tra trực tiếp bản đang xem, bằng tài khoản thử riêng, không dùng tài khoản khách hàng.
- 6 trang công khai, 21 trang khách hàng trên máy tính/điện thoại, 17 mục quản trị trên máy tính/điện thoại: 82 lượt mở trang, không ghi nhận lỗi chạy trang, lỗi API hoặc tràn ngang toàn trang trong các lượt này.
- 5 bài kiểm tra tự động đạt; trạng thái biên dịch cuối cùng: thành công.
- Các lần thử chưa bao phủ mọi nút quản trị hoặc mọi tình huống thực tế; không kết luận toàn bộ hệ thống không còn lỗi.

## Các thao tác đã thử thật

- Vé hỗ trợ: tạo vé, tải ảnh, tự kiểm tra nạp coin, khách gửi tin, tải lại đọc tin/ảnh, nhân viên trả lời, khách đọc phản hồi và thông báo, đóng vé và từ chối gửi thêm tin.
- Quyền truy cập: khách thường không mở được nội dung quản trị; các yêu cầu xem hỗ trợ nhân viên và cài đặt nhà cung cấp bị từ chối.
- PayOS: tạo đúng một đơn 8.000đ / 80 coin, chuyển tới trang thanh toán, mở lại liên kết, quay về khi hủy, xem đơn trong lịch sử. Không chuyển tiền.
- Quản trị nạp coin: sửa số tiền/coin hai bước, đọc lại sau tải trang, hủy đơn thử, cộng 80 coin vào tài khoản thử, từ chối cộng trùng, thu hồi về số dư cũ và từ chối cộng lại đơn đã thu hồi.
- UGPhone: yêu cầu nhập mã, từ chối tra cứu mã không thuộc tài khoản, mở hàng đợi/lịch sử, phân loại dữ liệu thử Live/Die tại máy, nhớ mục đã chọn sau mở lại.
- Cửa hàng: trang sản phẩm đang bán, giới hạn số lượng theo kho khả dụng là 5, nhập 999 được giới hạn về 5, nút tăng bị khóa ở mức tối đa, chặn mua khi thiếu coin. Không bấm mua.
- Điểm danh: nhận 5 coin trên tài khoản thử, từ chối yêu cầu điểm danh lặp, tải lại vẫn hiện đã điểm danh, đọc khoản nhận trong lịch sử coin.
- XCloud: tải cấu hình/gói thuê/khả dụng; mở hộp xác nhận của website và hủy, xác nhận không gửi yêu cầu thuê máy.
- AI hỗ trợ nhân viên: trả về gợi ý dạng dòng, nút dùng câu trả lời xuất hiện; không gửi gợi ý cho khách.
- Tiện ích: tải ZIP và kiểm tra ZIP nguyên vẹn, có manifest. Chưa cài/chạy đăng nhập tiện ích trong lượt này.

## Lỗi phát hiện và đã sửa

1. Lựa chọn trang chưa được lưu: yêu cầu lưu chỉ được tạo nhưng chưa thực thi. Bài kiểm tra mới thất bại trước sửa, đạt sau sửa; thao tác thật xác nhận giữ mục Lịch sử kích hoạt khi mở lại.
2. Thông báo hủy thanh toán xuất hiện hai lần: dùng cùng định danh để chỉ hiện một thông báo; đã kiểm tra lại.
3. Hộp sửa coin bước hai bị lớp nền che nút: nâng hộp lên trên lớp nền; thử sửa 9.000đ/90 coin rồi trả về 8.000đ/80 coin thành công.
4. Các trang dùng chung tiêu đề: bổ sung tiêu đề/mô tả riêng cho 31 trang nội dung; đã đọc lại trên nạp coin, UGPhone, hỗ trợ quản trị và chi tiết sản phẩm.

## Chưa kiểm tra trong lượt này

- Thanh toán ngân hàng thật, webhook cộng coin từ thanh toán mới và đối soát giao dịch thật.
- Mua tài khoản nhà cung cấp, nhiều sản phẩm trong một đơn, chuyển sang Đơn hàng sau mua thật; kích hoạt mã UGPhone đã mua và tạo máy thật.
- Thuê/gia hạn XCloud thật, tạo liên kết điều khiển và chất lượng kết nối thiết bị.
- Các trường hợp trên có thể tiêu tiền/giờ nhà cung cấp hoặc cần một giao dịch/thiết bị thật được cho phép dùng thử.
- Hoàn thành nhiệm vụ qua nhà rút gọn link, đổi thưởng thật, thay mật khẩu, gửi thông báo hàng loạt, xóa/sửa dữ liệu khách hàng, khóa mã thật, AI rà soát gian lận/AI kích hoạt.
- Chưa chạy lại trên website đã xuất bản sau các sửa lỗi; cần xuất bản để dùng các sửa này ở website thật.

## Dọn dữ liệu

Đã xóa ảnh, vé, tin nhắn, đơn nạp, lịch sử coin, điểm danh, thông báo, nhật ký và lựa chọn do tài khoản thử tạo; đưa coin thử về 0 và gỡ quyền quản trị tạm thời. Không mua hàng hoặc chuyển tiền thật, không sửa dữ liệu khách hàng.