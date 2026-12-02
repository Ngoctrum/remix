import { Link } from '@/lib/router-compat';
import { ArrowLeft, FileText } from 'lucide-react';

export default function Terms() {
  return (
    <div className="min-h-screen bg-background p-4 sm:p-8">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="w-4 h-4" /> Quay lại
        </Link>

        <div className="glass rounded-3xl p-6 sm:p-10">
          <div className="flex items-center gap-3 mb-6">
            <FileText className="w-8 h-8 text-sakura" />
            <h1 className="font-heading text-3xl text-gradient-sakura tracking-wider">ĐIỀU KHOẢN SỬ DỤNG</h1>
          </div>

          <div className="prose prose-invert prose-sm max-w-none space-y-4 font-anime text-muted-foreground">
            <p className="text-foreground font-medium">Cập nhật lần cuối: {new Date().toLocaleDateString('vi-VN')}</p>

            <h2 className="font-heading text-lg text-foreground">1. Chấp nhận điều khoản</h2>
            <p>Bằng việc sử dụng MoRa, bạn đồng ý với các điều khoản này. Nếu không đồng ý, vui lòng ngừng sử dụng dịch vụ.</p>

            <h2 className="font-heading text-lg text-foreground">2. Mô tả dịch vụ</h2>
            <p>MoRa là nền tảng kiếm coin thông qua hoàn thành nhiệm vụ hợp pháp (xem video, khảo sát, đăng bài) và đổi thưởng bằng thẻ quà tặng.</p>

            <h2 className="font-heading text-lg text-foreground">3. Tài khoản người dùng</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Bạn phải cung cấp thông tin chính xác khi đăng ký</li>
              <li>Mỗi người chỉ được sở hữu một tài khoản</li>
              <li>Bạn chịu trách nhiệm bảo mật tài khoản của mình</li>
              <li>Người dùng phải từ 13 tuổi trở lên</li>
            </ul>

            <h2 className="font-heading text-lg text-foreground">4. Coin và phần thưởng</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Coin không có giá trị tiền tệ thực tế</li>
              <li>Coin chỉ có thể đổi thành phần thưởng trong hệ thống</li>
              <li>MoRa có quyền điều chỉnh tỷ lệ quy đổi</li>
              <li>Phần thưởng cần được admin phê duyệt trong 24 giờ</li>
            </ul>

            <h2 className="font-heading text-lg text-foreground">5. Hành vi bị cấm</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Gian lận, hack hoặc lạm dụng hệ thống</li>
              <li>Tạo nhiều tài khoản để trục lợi</li>
              <li>Sử dụng bot hoặc script tự động</li>
              <li>Chia sẻ tài khoản với người khác</li>
            </ul>

            <h2 className="font-heading text-lg text-foreground">6. Chấm dứt dịch vụ</h2>
            <p>MoRa có quyền đình chỉ hoặc xóa tài khoản vi phạm điều khoản mà không cần thông báo trước.</p>

            <h2 className="font-heading text-lg text-foreground">7. Liên hệ</h2>
            <p>Mọi thắc mắc về điều khoản, vui lòng liên hệ qua email hỗ trợ của MoRa.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
