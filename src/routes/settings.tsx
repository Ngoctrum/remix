import { createFileRoute } from "@tanstack/react-router";
import UserSettings from "@/pages/UserSettings";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/settings")({
  component: () => (
    <ProtectedRoute>
      <UserSettings />
    </ProtectedRoute>
  ),
});
