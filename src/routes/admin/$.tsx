import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Admin from "@/pages/Admin";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/admin/$")({
  head: ({ params }) => pageHead(`Quản trị ${params._splat ?? "dịch vụ"}`, "Quản lý người dùng, giao dịch, cửa hàng và hỗ trợ MoRa."),
  component: () => (
    <ProtectedRoute>
      <Admin />
    </ProtectedRoute>
  ),
});
