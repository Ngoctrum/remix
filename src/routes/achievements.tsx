import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Achievements from "@/pages/Achievements";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/achievements")({
  head: () => pageHead("Thành tựu", "Theo dõi thành tựu và tiến độ nhận thưởng trên MoRa."),
  component: () => (
    <ProtectedRoute>
      <Achievements />
    </ProtectedRoute>
  ),
});
