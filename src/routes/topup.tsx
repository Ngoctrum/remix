import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import TopUp from "@/pages/TopUp";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/topup")({
  head: () => pageHead("Nạp coin", "Nạp coin bằng ngân hàng và theo dõi biên nhận thanh toán MoRa."),
  component: () => (
    <ProtectedRoute>
      <TopUp />
    </ProtectedRoute>
  ),
});
