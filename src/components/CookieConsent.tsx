import { useState, useEffect } from 'react';
import { Link } from '@/lib/router-compat';
import { Button } from '@/components/ui/button';
import { Cookie, X } from 'lucide-react';

export default function CookieConsent() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const accepted = localStorage.getItem('mora_cookie_consent');
    if (!accepted) setShow(true);
  }, []);

  const accept = () => {
    localStorage.setItem('mora_cookie_consent', 'accepted');
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] p-4 lg:p-6">
      <div className="max-w-xl mx-auto glass rounded-2xl p-4 border border-border/50 shadow-2xl">
        <div className="flex items-start gap-3">
          <Cookie className="w-6 h-6 text-accent flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-anime text-foreground">
              🍪 MoRa sử dụng cookie để duy trì phiên đăng nhập. Xem thêm tại{' '}
              <Link to="/cookie-policy" className="text-sakura hover:underline">Chính sách Cookie</Link>.
            </p>
            <div className="flex gap-2 mt-3">
              <Button onClick={accept} size="sm" className="bg-gradient-sakura text-primary-foreground font-anime rounded-xl text-xs">
                Chấp nhận
              </Button>
              <Button onClick={accept} variant="ghost" size="sm" className="font-anime rounded-xl text-xs">
                <X className="w-3 h-3 mr-1" /> Đóng
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
