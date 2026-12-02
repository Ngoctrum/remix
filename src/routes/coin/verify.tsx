import { createFileRoute } from "@tanstack/react-router";
import LinkVerify from "@/pages/LinkVerify";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/coin/verify")({
  component: () => (
    <ProtectedRoute>
      <LinkVerify />
    </ProtectedRoute>
  ),
});
