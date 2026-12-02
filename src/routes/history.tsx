import { createFileRoute } from "@tanstack/react-router";
import CoinHistory from "@/pages/CoinHistory";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/history")({
  component: () => (
    <ProtectedRoute>
      <CoinHistory />
    </ProtectedRoute>
  ),
});
