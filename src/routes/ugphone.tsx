import { createFileRoute } from "@tanstack/react-router";
import UgphoneActivate from "@/pages/UgphoneActivate";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/ugphone")({
  component: () => (
    <ProtectedRoute>
      <UgphoneActivate />
    </ProtectedRoute>
  ),
});
