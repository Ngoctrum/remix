import { createFileRoute } from "@tanstack/react-router";
import XCloudRent from "@/pages/XCloudRent";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/xcloud/")({
  component: () => (
    <ProtectedRoute>
      <XCloudRent />
    </ProtectedRoute>
  ),
});
