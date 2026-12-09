import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import XCloudControl from "@/pages/XCloudControl";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/xcloud/control/$id")({
  head: () => pageHead("Điều khiển XCloud Phone", "Điều khiển thiết bị XCloud Phone thuộc tài khoản MoRa."),
  component: () => (
    <ProtectedRoute>
      <XCloudControl />
    </ProtectedRoute>
  ),
});
