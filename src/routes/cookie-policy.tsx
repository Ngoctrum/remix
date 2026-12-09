import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import CookiePolicy from "@/pages/CookiePolicy";

export const Route = createFileRoute("/cookie-policy")({
  head: () => pageHead("Chính sách cookie", "Thông tin về cookie và quyền riêng tư khi sử dụng MoRa."),
  component: CookiePolicy,
});
