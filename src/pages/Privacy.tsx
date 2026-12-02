import { Link } from '@/lib/router-compat';
import { ArrowLeft, Shield } from 'lucide-react';

export default function Privacy() {
  return (
    <div className="min-h-screen bg-background p-4 sm:p-8">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="w-4 h-4" /> Quay lại
        </Link>

        <div className="glass rounded-3xl p-6 sm:p-10">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="w-8 h-8 text-sakura" />
            <h1 className="font-heading text-3xl text-gradient-sakura tracking-wider">CHÍNH SÁCH BẢO MẬT</h1>
          </div>

          <div className="prose prose-invert prose-sm max-w-none space-y-4 font-anime text-muted-foreground">
            <p className="text-foreground font-medium">Cập nhật lần cuối: {new Date().toLocaleDateString('vi-VN')}</p>

            <h2 className="font-heading text-lg text-foreground">1. Dữ liệu chúng tôi thu thập</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Thông tin tài khoản:</strong> email, username, avatar</li>
              <li><strong>Hoạt động:</strong> lịch sử nhiệm vụ, giao dịch coin, điểm danh</li>
              <li><strong>Thiết bị:</strong> loại trình duyệt, địa chỉ IP (cho bảo mật)</li>
            </ul>

            <h2 className="font-heading text-lg text-foreground">2. Mục đích sử dụng dữ liệu</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Cung cấp và cải thiện dịch vụ</li>
              <li>Xác thực và bảo mật tài khoản</li>
              <li>Phát hiện gian lận</li>
              <li>Thống kê và phân tích (ẩn danh)</li>
            </ul>

            <h2 className="font-heading text-lg text-foreground">3. Bảo vệ dữ liệu</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Mật khẩu được mã hóa bcrypt</li>
              <li>Kết nối HTTPS/SSL</li>
              <li>Row Level Security (RLS) cho database</li>
              <li>Xác thực JWT cho mỗi request</li>
            </ul>

            <h2 className="font-heading text-lg text-foreground">4. Quyền của bạn (GDPR)</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Quyền truy cập:</strong> Xem tất cả dữ liệu cá nhân</li>
              <li><strong>Quyền xuất dữ liệu:</strong> Tải xuống dữ liệu dạng JSON</li>
              <li><strong>Quyền xóa:</strong> Yêu cầu xóa tài khoản và dữ liệu</li>
              <li><strong>Quyền sửa:</strong> Cập nhật thông tin cá nhân</li>
            </ul>

            <h2 className="font-heading text-lg text-foreground">5. Lưu trữ dữ liệu</h2>
            <p>Dữ liệu được lưu trữ an toàn trên hạ tầng đám mây. Khi yêu cầu xóa, dữ liệu sẽ bị xóa trong vòng 30 ngày.</p>

            <h2 className="font-heading text-lg text-foreground">6. Cookie</h2>
            <p>Chúng tôi sử dụng cookie cần thiết để duy trì phiên đăng nhập. Xem thêm tại <Link to="/cookie-policy" className="text-sakura hover:underline">Chính sách Cookie</Link>.</p>

            <h2 className="font-heading text-lg text-foreground">7. Liên hệ</h2>
            <p>Để thực hiện quyền của bạn hoặc thắc mắc, vui lòng liên hệ qua trang Cá nhân → Bảo mật.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
