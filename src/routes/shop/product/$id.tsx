import { createFileRoute } from "@tanstack/react-router";
import ShopProductDetail from "@/pages/ShopProductDetail";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/shop/product/$id")({
  component: () => (
    <ProtectedRoute>
      <ShopProductDetail />
    </ProtectedRoute>
  ),
});
