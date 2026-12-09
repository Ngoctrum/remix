import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Terms from "@/pages/Terms";

export const Route = createFileRoute("/terms")({
  head: () => pageHead("Điều khoản sử dụng", "Điều khoản sử dụng coin, dịch vụ và tài khoản MoRa."),
  component: Terms,
});
