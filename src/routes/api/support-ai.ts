import { createFileRoute } from "@tanstack/react-router";
import { handle } from "@/lib/edge/support-ai.server";

export const Route = createFileRoute("/api/support-ai")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      OPTIONS: ({ request }) => handle(request),
    },
  },
});
