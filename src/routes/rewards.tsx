import { createFileRoute } from "@tanstack/react-router";
import Rewards from "@/pages/Rewards";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/rewards")({
  component: () => (
    <ProtectedRoute>
      <Rewards />
    </ProtectedRoute>
  ),
});
