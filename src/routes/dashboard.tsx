import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Dashboard from "@/pages/Dashboard";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/dashboard")({
  head: () => pageHead("Tổng quan tài khoản", "Xem số dư coin, nhiệm vụ và hoạt động tài khoản MoRa."),
  component: () => (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  ),
});
