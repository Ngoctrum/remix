import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Shop from "@/pages/Shop";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/shop/")({
  head: () => pageHead("Cửa hàng", "Xem tài khoản và mã dịch vụ có sẵn trong cửa hàng MoRa."),
  component: () => (
    <ProtectedRoute>
      <Shop />
    </ProtectedRoute>
  ),
});
