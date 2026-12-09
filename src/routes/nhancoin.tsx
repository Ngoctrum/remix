import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import BypassCoin from "@/pages/BypassCoin";

export const Route = createFileRoute("/nhancoin")({
  head: () => pageHead("Nhận coin từ link", "Kiểm tra kết quả nhận coin từ liên kết MoRa."),
  component: BypassCoin,
});
