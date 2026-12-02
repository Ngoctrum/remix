import { createFileRoute } from "@tanstack/react-router";
import Tasks from "@/pages/Tasks";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/tasks")({
  component: () => (
    <ProtectedRoute>
      <Tasks />
    </ProtectedRoute>
  ),
});
