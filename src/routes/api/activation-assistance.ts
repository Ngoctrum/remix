import { createFileRoute } from "@tanstack/react-router";
import { handle } from "@/lib/edge/activation-assistance.server";

export const Route = createFileRoute("/api/activation-assistance")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      OPTIONS: ({ request }) => handle(request),
    },
  },
});
