import { Link } from '@/lib/router-compat';
import { Button } from '@/components/ui/button';
import { Coins, ListTodo, Gift, Trophy, Shield, Sparkles, ArrowRight } from 'lucide-react';
import SakuraPetals from '@/components/SakuraPetals';
import mascot from '@/assets/mascot.png';

const features = [
  { icon: ListTodo, title: 'Làm nhiệm vụ', desc: 'Hoàn thành nhiệm vụ đa dạng: xem video, khảo sát, đăng bài', gradient: 'from-cyan-400 to-blue-500' },
  { icon: Coins, title: 'Kiếm coin', desc: 'Nhận coin sau mỗi nhiệm vụ hoàn thành, tích lũy mỗi ngày', gradient: 'from-yellow-400 to-amber-500' },
  { icon: Gift, title: 'Đổi thưởng', desc: 'Đổi coin lấy thẻ Google Play, Shopee, Momo và nhiều hơn', gradient: 'from-pink-400 to-rose-500' },
  { icon: Trophy, title: 'Xếp hạng', desc: 'Cạnh tranh với người chơi khác trên bảng xếp hạng', gradient: 'from-violet-400 to-purple-500' },
];

export default function Index() {
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <SakuraPetals />
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-sakura/5 rounded-full blur-[100px]" />
      <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-[120px]" />

      {/* Hero */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-[80vh] px-4 text-center">
        <div className="relative mb-6">
          <img src={mascot} alt="MoRa mascot" className="w-28 h-28 sm:w-36 sm:h-36 animate-float" />
          <div className="absolute -top-2 -right-2">
            <Sparkles className="w-8 h-8 text-sakura animate-pulse" />
          </div>
        </div>

        <h1 className="font-heading text-5xl sm:text-7xl text-gradient-sakura tracking-wider mb-3">
          MoRa
        </h1>
        <p className="text-lg sm:text-xl text-muted-foreground font-anime max-w-md mb-2">
          ✨ Hệ thống kiếm coin & đổi thưởng ✨
        </p>
        <p className="text-sm text-muted-foreground font-anime max-w-sm mb-8">
          Hoàn thành nhiệm vụ mỗi ngày, tích lũy coin và đổi lấy thẻ quà tặng hấp dẫn~ 🌸
        </p>

        <div className="flex gap-3">
          <Link to="/register">
            <Button className="bg-gradient-sakura text-primary-foreground font-heading text-lg tracking-wider rounded-2xl px-8 py-6 hover:opacity-90">
              BẮT ĐẦU NGAY <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
          <Link to="/login">
            <Button variant="outline" className="font-heading text-lg tracking-wider rounded-2xl px-8 py-6 border-sakura/30 text-sakura hover:bg-sakura/10">
              ĐĂNG NHẬP
            </Button>
          </Link>
        </div>
      </div>

      {/* Features */}
      <div className="relative z-10 px-4 pb-20 max-w-4xl mx-auto">
        <h2 className="font-heading text-3xl text-center text-gradient-gold tracking-wider mb-8">TÍNH NĂNG</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {features.map(({ icon: Icon, title, desc, gradient }) => (
            <div key={title} className="glass rounded-2xl p-5 hover:scale-[1.02] transition-transform relative overflow-hidden group">
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${gradient}`} />
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-br ${gradient} mb-3 group-hover:scale-110 transition-transform`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-heading text-lg tracking-wider mb-1">{title}</h3>
              <p className="text-sm text-muted-foreground font-anime">{desc}</p>
            </div>
          ))}
        </div>

        {/* Security badge */}
        <div className="mt-12 glass rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-br from-green-400 to-emerald-500 flex-shrink-0">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="font-heading text-base tracking-wider">AN TOÀN & BẢO MẬT</h3>
            <p className="text-xs text-muted-foreground font-anime">
              Mã hóa HTTPS, xác thực JWT, bảo vệ RLS, chống SQL Injection & XSS. Dữ liệu của bạn luôn an toàn~ 🔒
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 text-center py-8 border-t border-border/30">
        <p className="text-xs text-muted-foreground font-anime">© 2026 MoRa · Hệ thống nhận thưởng 🌸</p>
      </footer>
    </div>
  );
}
