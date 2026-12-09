import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Profile from "@/pages/Profile";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/profile")({
  head: () => pageHead("Trang cá nhân", "Xem và quản lý thông tin tài khoản cá nhân MoRa."),
  component: () => (
    <ProtectedRoute>
      <Profile />
    </ProtectedRoute>
  ),
});
