import { createFileRoute } from "@tanstack/react-router";
import DailyCheckin from "@/pages/DailyCheckin";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/checkin")({
  component: () => (
    <ProtectedRoute>
      <DailyCheckin />
    </ProtectedRoute>
  ),
});
