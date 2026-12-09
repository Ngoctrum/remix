import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Admin from "@/pages/Admin";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/admin/")({
  head: () => pageHead("Tổng quan quản trị", "Tổng quan quản lý hoạt động, coin và dịch vụ trên MoRa."),
  component: () => (
    <ProtectedRoute>
      <Admin />
    </ProtectedRoute>
  ),
});
