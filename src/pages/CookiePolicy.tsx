import { Link } from '@/lib/router-compat';
import { ArrowLeft, Cookie } from 'lucide-react';

export default function CookiePolicy() {
  return (
    <div className="min-h-screen bg-background p-4 sm:p-8">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="w-4 h-4" /> Quay lại
        </Link>

        <div className="glass rounded-3xl p-6 sm:p-10">
          <div className="flex items-center gap-3 mb-6">
            <Cookie className="w-8 h-8 text-sakura" />
            <h1 className="font-heading text-3xl text-gradient-sakura tracking-wider">CHÍNH SÁCH COOKIE</h1>
          </div>

          <div className="prose prose-invert prose-sm max-w-none space-y-4 font-anime text-muted-foreground">
            <p className="text-foreground font-medium">Cập nhật lần cuối: {new Date().toLocaleDateString('vi-VN')}</p>

            <h2 className="font-heading text-lg text-foreground">1. Cookie là gì?</h2>
            <p>Cookie là các tệp nhỏ được lưu trữ trên thiết bị của bạn khi truy cập website, giúp ghi nhớ thông tin phiên làm việc.</p>

            <h2 className="font-heading text-lg text-foreground">2. Các loại cookie chúng tôi sử dụng</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Cookie cần thiết:</strong> Duy trì phiên đăng nhập và xác thực người dùng. Không thể tắt.</li>
              <li><strong>Cookie hiệu suất:</strong> Thu thập thông tin ẩn danh về cách sử dụng website để cải thiện.</li>
            </ul>

            <h2 className="font-heading text-lg text-foreground">3. Quản lý cookie</h2>
            <p>Bạn có thể quản lý cookie thông qua cài đặt trình duyệt. Tuy nhiên, việc tắt cookie cần thiết có thể ảnh hưởng đến trải nghiệm sử dụng.</p>

            <h2 className="font-heading text-lg text-foreground">4. Cookie bên thứ ba</h2>
            <p>MoRa không sử dụng cookie theo dõi của bên thứ ba.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
