import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Notifications from "@/pages/Notifications";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/notifications")({
  head: () => pageHead("Thông báo", "Đọc thông báo giao dịch và cập nhật tài khoản MoRa."),
  component: () => (
    <ProtectedRoute>
      <Notifications />
    </ProtectedRoute>
  ),
});
