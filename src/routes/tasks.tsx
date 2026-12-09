import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Tasks from "@/pages/Tasks";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/tasks")({
  head: () => pageHead("Nhiệm vụ", "Xem nhiệm vụ và tiến độ nhận coin trên MoRa."),
  component: () => (
    <ProtectedRoute>
      <Tasks />
    </ProtectedRoute>
  ),
});
