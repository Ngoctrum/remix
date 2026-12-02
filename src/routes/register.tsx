import { createFileRoute } from "@tanstack/react-router";
import Register from "@/pages/Register";
import { PublicRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/register")({
  component: () => (
    <PublicRoute>
      <Register />
    </PublicRoute>
  ),
});
