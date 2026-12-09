import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import UserSettings from "@/pages/UserSettings";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("Cài đặt tài khoản", "Quản lý các tùy chọn cá nhân khi sử dụng MoRa."),
  component: () => (
    <ProtectedRoute>
      <UserSettings />
    </ProtectedRoute>
  ),
});
