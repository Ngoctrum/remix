import { createFileRoute } from "@tanstack/react-router";
import { handle } from "@/lib/edge/parent-site.server";

export const Route = createFileRoute("/api/parent-site")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      OPTIONS: ({ request }) => handle(request),
    },
  },
});
