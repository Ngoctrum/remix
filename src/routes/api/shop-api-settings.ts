import { createFileRoute } from "@tanstack/react-router";
import { handle } from "@/lib/edge/shop-api-settings.server";

export const Route = createFileRoute("/api/shop-api-settings")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      OPTIONS: ({ request }) => handle(request),
    },
  },
});
