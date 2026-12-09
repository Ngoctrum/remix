import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Login from "@/pages/Login";
import { PublicRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/login")({
  head: () => pageHead("Đăng nhập", "Đăng nhập MoRa để quản lý coin, đơn hàng và thiết bị cloud."),
  component: () => (
    <PublicRoute>
      <Login />
    </PublicRoute>
  ),
});
