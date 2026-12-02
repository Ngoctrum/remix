import { createFileRoute } from "@tanstack/react-router";
import BypassCoin from "@/pages/BypassCoin";

export const Route = createFileRoute("/nhancoin")({
  component: BypassCoin,
});
