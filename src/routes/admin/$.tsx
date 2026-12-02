import { createFileRoute } from "@tanstack/react-router";
import Admin from "@/pages/Admin";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/admin/$")({
  component: () => (
    <ProtectedRoute>
      <Admin />
    </ProtectedRoute>
  ),
});
