import { createFileRoute } from "@tanstack/react-router";
import { handle } from "@/lib/edge/detect-suspicious.server";

export const Route = createFileRoute("/api/detect-suspicious")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      OPTIONS: ({ request }) => handle(request),
    },
  },
});
