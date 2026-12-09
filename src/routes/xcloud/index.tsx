import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import XCloudRent from "@/pages/XCloudRent";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/xcloud/")({
  head: () => pageHead("Thuê XCloud Phone", "Thuê XCloud Phone theo giờ và quản lý thiết bị trên MoRa."),
  component: () => (
    <ProtectedRoute>
      <XCloudRent />
    </ProtectedRoute>
  ),
});
