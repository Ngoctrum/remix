import { createFileRoute } from "@tanstack/react-router";
import { handle } from "@/lib/edge/ugphone.server";

export const Route = createFileRoute("/api/ugphone")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      OPTIONS: ({ request }) => handle(request),
    },
  },
});
