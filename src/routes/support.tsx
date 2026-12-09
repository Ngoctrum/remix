import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Support from "@/pages/Support";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/support")({
  head: () => pageHead("Hỗ trợ khách hàng", "Gửi vé, theo dõi tự kiểm tra và trao đổi với nhân viên MoRa."),
  component: () => (
    <ProtectedRoute>
      <Support />
    </ProtectedRoute>
  ),
});
