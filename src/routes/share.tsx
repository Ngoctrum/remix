import { createFileRoute } from "@tanstack/react-router";
import ShareLinks from "@/pages/ShareLinks";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/share")({
  component: () => (
    <ProtectedRoute>
      <ShareLinks />
    </ProtectedRoute>
  ),
});
