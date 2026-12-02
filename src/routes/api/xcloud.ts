import { createFileRoute } from "@tanstack/react-router";
import { handle } from "@/lib/edge/xcloud.server";

export const Route = createFileRoute("/api/xcloud")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      OPTIONS: ({ request }) => handle(request),
    },
  },
});
