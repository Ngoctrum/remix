import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import UgphoneActivate from "@/pages/UgphoneActivate";
import { ProtectedRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/ugphone")({
  head: () => pageHead("Kích hoạt UGPhone", "Kích hoạt mã UGPhone và theo dõi kết quả trong tài khoản MoRa."),
  component: () => (
    <ProtectedRoute>
      <UgphoneActivate />
    </ProtectedRoute>
  ),
});
