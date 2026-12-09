import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Privacy from "@/pages/Privacy";

export const Route = createFileRoute("/privacy")({
  head: () => pageHead("Chính sách bảo mật", "Chính sách bảo vệ dữ liệu và quyền riêng tư của MoRa."),
  component: Privacy,
});
