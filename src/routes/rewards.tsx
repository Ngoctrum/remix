import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Rewards from "@/pages/Rewards";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/rewards")({
  head: () => pageHead("Phần thưởng", "Xem các phần thưởng có thể đổi bằng coin trên MoRa."),
  component: () => (
    <ProtectedRoute>
      <Rewards />
    </ProtectedRoute>
  ),
});
