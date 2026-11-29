# Remix of Remix Coin Collector Mora

Xây dựng một hệ thống web PHP thuần (không framework) sử dụng MySQL tên là "Coin Reward System" với đầy đủ chức năng sau:

HỆ THỐNG NGƯỜI DÙNG (AUTH)

Đăng ký:

Nhập email, username, password

Kiểm tra:

Email không trùng

Username không trùng

Password tối thiểu 8 ký tự

Mã hóa password bằng bcrypt

Coin mặc định = 0

Trạng thái = active

Sau khi đăng ký → chuyển sang login

Đăng nhập:

Kiểm tra email + password

Sai email → "Email không tồn tại"

Sai password → "Sai mật khẩu"

Đúng → tạo session bảo mật, lưu user_id

Session timeout: 30 phút

Logout:

Xóa toàn bộ session

Redirect về login

Đổi mật khẩu:

Nhập mật khẩu cũ + mới

Kiểm tra mật khẩu cũ đúng

Mật khẩu mới >= 8 ký tự

Hash bcrypt rồi lưu

DASHBOARD

Hiển thị:

Coin hiện tại (rõ ràng, nổi bật)

Thống kê cơ bản (task đã làm, reward đã đổi)

Menu điều hướng

HỆ THỐNG NHIỆM VỤ (TASK) Database:

tasks (id, name, description, type, coin_reward, created_at)

user_tasks (id, user_id, task_id, status, completed_at)

Chức năng:

Hiển thị danh sách task:

Tên, mô tả, loại (video/khảo sát/bài đăng), coin

Nếu đã làm → "Đã hoàn thành"

Nếu chưa → nút "Làm nhiệm vụ"

Khi làm nhiệm vụ:

Kiểm tra chưa làm trước đó

Nếu hợp lệ:

Cộng coin vào user

Lưu user_tasks

Lưu lịch sử coin

Hiển thị thông báo thành công

Không cho làm lại

HỆ THỐNG PHẦN THƯỞNG (REWARD) Database:

rewards (id, name, provider, coin_cost, description)

user_rewards (id, user_id, reward_id, redemption_code, created_at)

Chức năng:

Hiển thị danh sách reward:

Tên, nhà cung cấp (Google Play, Shopee, Momo...), giá coin

Nếu không đủ coin → disable nút

Nếu đủ → cho đổi

Khi đổi:

Kiểm tra đủ coin

Trừ coin

Tạo mã code ngẫu nhiên (redemption_code)

Lưu user_rewards

Lưu lịch sử coin

Hiển thị thành công

LỊCH SỬ COIN Database:

coin_history (id, user_id, type, amount, task_id, reward_id, timestamp)

Chức năng:

Hiển thị:

Kiếm / tiêu

Số coin

Thời gian

Sắp xếp mới nhất trước

Filter theo loại

ADMIN PANEL

Phân quyền:

users.role = user / admin

Chỉ admin truy cập /admin

Chức năng:

Quản lý user:

Xem danh sách

Sửa email, username, coin

Xóa user

Quản lý task:

Thêm / sửa / xóa

Quản lý reward:

Thêm / sửa / xóa

HỆ THỐNG LINK CHIA SẺ (BYPASS LINK) Database:

bypass_links (id, user_id, task_id, code, created_at)

Chức năng:

Tạo link: domain/nhancoin?code=xxxx

Người khác truy cập:

Xác nhận hoàn thành task

Nhận coin

Cộng coin:

Người làm task

Người chia sẻ (bonus)

Không cho dùng lại nhiều lần

BẢO MẬT

Sử dụng PDO + prepared statements (chống SQL Injection)

Validate toàn bộ input

Session HttpOnly

Hash password bcrypt

Rate limit:

Sai login 5 lần → khóa 15 phút

GIAO DIỆN

HTML + CSS cơ bản (responsive)

Trang gồm:

Login

Register

Dashboard

Tasks

Rewards

History

Admin panel

YÊU CẦU CODE

Code rõ ràng, tách file:

config.php

db.php

auth.php

tasks.php

rewards.php

Có comment giải thích

Sử dụng structure MVC đơn giản nếu có thể

Mục tiêu: hệ thống chạy được hoàn chỉnh, có thể deploy thực tế.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6b9dc969-262c-4994-975a-a8bb71ed35ea).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
