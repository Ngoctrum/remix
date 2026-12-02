import { createFileRoute } from "@tanstack/react-router";
import Leaderboard from "@/pages/Leaderboard";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/leaderboard")({
  component: () => (
    <ProtectedRoute>
      <Leaderboard />
    </ProtectedRoute>
  ),
});
