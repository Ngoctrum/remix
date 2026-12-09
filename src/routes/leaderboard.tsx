import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Leaderboard from "@/pages/Leaderboard";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/leaderboard")({
  head: () => pageHead("Bảng xếp hạng", "Bảng xếp hạng hoạt động và coin của cộng đồng MoRa."),
  component: () => (
    <ProtectedRoute>
      <Leaderboard />
    </ProtectedRoute>
  ),
});
