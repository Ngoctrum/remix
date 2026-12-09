import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import DailyCheckin from "@/pages/DailyCheckin";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/checkin")({
  head: () => pageHead("Điểm danh", "Điểm danh và theo dõi chuỗi ngày nhận coin trên MoRa."),
  component: () => (
    <ProtectedRoute>
      <DailyCheckin />
    </ProtectedRoute>
  ),
});
