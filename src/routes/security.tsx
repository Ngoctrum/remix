import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import LoginHistory from "@/pages/LoginHistory";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/security")({
  head: () => pageHead("Bảo mật tài khoản", "Theo dõi lịch sử đăng nhập và bảo mật tài khoản MoRa."),
  component: () => (
    <ProtectedRoute>
      <LoginHistory />
    </ProtectedRoute>
  ),
});
