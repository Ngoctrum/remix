import { createFileRoute } from "@tanstack/react-router";
import Achievements from "@/pages/Achievements";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/achievements")({
  component: () => (
    <ProtectedRoute>
      <Achievements />
    </ProtectedRoute>
  ),
});
