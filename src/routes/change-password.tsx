import { createFileRoute } from "@tanstack/react-router";
import ChangePassword from "@/pages/ChangePassword";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/change-password")({
  component: () => (
    <ProtectedRoute>
      <ChangePassword />
    </ProtectedRoute>
  ),
});
