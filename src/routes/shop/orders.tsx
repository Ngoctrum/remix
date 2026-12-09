import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import ShopOrders from "@/pages/ShopOrders";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/shop/orders")({
  head: () => pageHead("Đơn hàng", "Theo dõi đơn hàng và mã dịch vụ đã mua trên MoRa."),
  component: () => (
    <ProtectedRoute>
      <ShopOrders />
    </ProtectedRoute>
  ),
});
