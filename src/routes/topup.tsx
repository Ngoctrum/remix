import { createFileRoute } from "@tanstack/react-router";
import TopUp from "@/pages/TopUp";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/topup")({
  component: () => (
    <ProtectedRoute>
      <TopUp />
    </ProtectedRoute>
  ),
});
