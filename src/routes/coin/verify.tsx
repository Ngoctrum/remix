import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import LinkVerify from "@/pages/LinkVerify";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/coin/verify")({
  head: () => pageHead("Xác nhận nhiệm vụ liên kết", "Kiểm tra hoàn thành nhiệm vụ liên kết và nhận coin MoRa."),
  component: () => (
    <ProtectedRoute>
      <LinkVerify />
    </ProtectedRoute>
  ),
});
