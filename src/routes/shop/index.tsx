import { createFileRoute } from "@tanstack/react-router";
import Shop from "@/pages/Shop";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/shop/")({
  component: () => (
    <ProtectedRoute>
      <Shop />
    </ProtectedRoute>
  ),
});
