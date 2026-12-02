import { createFileRoute } from "@tanstack/react-router";
import ShopOrders from "@/pages/ShopOrders";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/shop/orders")({
  component: () => (
    <ProtectedRoute>
      <ShopOrders />
    </ProtectedRoute>
  ),
});
