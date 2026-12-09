import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import CoinHistory from "@/pages/CoinHistory";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/history")({
  head: () => pageHead("Lịch sử coin", "Theo dõi các khoản nhận và chi coin trong tài khoản MoRa."),
  component: () => (
    <ProtectedRoute>
      <CoinHistory />
    </ProtectedRoute>
  ),
});
