import { createFileRoute } from "@tanstack/react-router";
import { handle } from "@/lib/edge/diagnose-link-error.server";

export const Route = createFileRoute("/api/diagnose-link-error")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      OPTIONS: ({ request }) => handle(request),
    },
  },
});
