import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import ShopProductDetail from "@/pages/ShopProductDetail";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/shop/product/$id")({
  head: () => pageHead("Chi tiết sản phẩm", "Xem giá, số lượng và thông tin sản phẩm trong cửa hàng MoRa."),
  component: () => (
    <ProtectedRoute>
      <ShopProductDetail />
    </ProtectedRoute>
  ),
});
