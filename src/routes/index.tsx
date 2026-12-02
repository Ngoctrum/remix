import { createFileRoute } from "@tanstack/react-router";
import Index from "@/pages/Index";
import { PublicRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/")({
  component: () => (
    <PublicRoute>
      <Index />
    </PublicRoute>
  ),
});
