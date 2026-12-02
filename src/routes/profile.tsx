import { createFileRoute } from "@tanstack/react-router";
import Profile from "@/pages/Profile";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/profile")({
  component: () => (
    <ProtectedRoute>
      <Profile />
    </ProtectedRoute>
  ),
});
