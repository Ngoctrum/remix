import { createFileRoute } from "@tanstack/react-router";
import { handle } from "@/lib/edge/topup.server";

export const Route = createFileRoute("/api/topup")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
      OPTIONS: ({ request }) => handle(request),
    },
  },
});
