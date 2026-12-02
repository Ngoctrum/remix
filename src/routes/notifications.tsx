import { createFileRoute } from "@tanstack/react-router";
import Notifications from "@/pages/Notifications";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/notifications")({
  component: () => (
    <ProtectedRoute>
      <Notifications />
    </ProtectedRoute>
  ),
});
