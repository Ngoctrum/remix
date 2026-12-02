import { createFileRoute } from "@tanstack/react-router";
import XCloudControl from "@/pages/XCloudControl";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/xcloud/control/$id")({
  component: () => (
    <ProtectedRoute>
      <XCloudControl />
    </ProtectedRoute>
  ),
});
