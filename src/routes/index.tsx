import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import Index from "@/pages/Index";
import { PublicRoute } from "@/components/RouteGuards";

export const Route = createFileRoute("/")({
  head: () => pageHead("MoRa — Coin và tài khoản cloud", "MoRa: nhiệm vụ, coin, tài khoản UGPhone và thuê XCloud Phone."),
  component: () => (
    <PublicRoute>
      <Index />
    </PublicRoute>
  ),
});
