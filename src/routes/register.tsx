import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Register from "@/pages/Register";
import { PublicRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/register")({
  head: () => pageHead("Đăng ký", "Tạo tài khoản MoRa để nhận coin và quản lý đơn hàng."),
  component: () => (
    <PublicRoute>
      <Register />
    </PublicRoute>
  ),
});
