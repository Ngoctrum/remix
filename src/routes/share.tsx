import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import ShareLinks from "@/pages/ShareLinks";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/share")({
  head: () => pageHead("Chia sẻ liên kết", "Quản lý các liên kết chia sẻ trong tài khoản MoRa."),
  component: () => (
    <ProtectedRoute>
      <ShareLinks />
    </ProtectedRoute>
  ),
});
