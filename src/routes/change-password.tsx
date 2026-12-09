import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import ChangePassword from "@/pages/ChangePassword";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/change-password")({
  head: () => pageHead("Đổi mật khẩu", "Quản lý mật khẩu đăng nhập tài khoản MoRa."),
  component: () => (
    <ProtectedRoute>
      <ChangePassword />
    </ProtectedRoute>
  ),
});
