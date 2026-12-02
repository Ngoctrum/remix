import { createFileRoute } from "@tanstack/react-router";
import { handle } from "@/lib/edge/support.server";

export const Route = createFileRoute("/api/support")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      OPTIONS: ({ request }) => handle(request),
    },
  },
});
