import { createFileRoute } from "@tanstack/react-router";
import { handle } from "@/lib/edge/shorten-link.server";

export const Route = createFileRoute("/api/shorten-link")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      OPTIONS: ({ request }) => handle(request),
    },
  },
});
