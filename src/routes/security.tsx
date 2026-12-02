import { createFileRoute } from "@tanstack/react-router";
import LoginHistory from "@/pages/LoginHistory";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/security")({
  component: () => (
    <ProtectedRoute>
      <LoginHistory />
    </ProtectedRoute>
  ),
});
